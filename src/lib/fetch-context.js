// Forge backend data fetching: Jira issue + linked Confluence decision pages.
// Kept separate from the pure analysis engine (drift.js) so the engine stays
// unit-testable offline. All calls run asUser(), so the app can only read
// what the invoking user can already see.

import api, { route } from '@forge/api';
import {
  extractAdfText,
  collectAdfLinks,
  stripHtml,
  extractConfluencePageId,
  isConfluenceUrl,
} from './text.js';

const ISSUE_FIELDS =
  'summary,description,status,priority,labels,assignee,created,updated,duedate,issuelinks';

async function fetchIssue(issueKey) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}?fields=${ISSUE_FIELDS}`);
  if (!response.ok) {
    throw new Error(`Could not fetch issue ${issueKey} (status ${response.status}).`);
  }
  const data = await response.json();
  const f = data.fields || {};
  const blockers = (f.issuelinks || [])
    .filter((link) => link.inwardIssue && /block/i.test(link.type?.name || ''))
    .map((link) => ({
      key: link.inwardIssue.key,
      status: link.inwardIssue.fields?.status?.name || 'Unknown',
      statusCategory: link.inwardIssue.fields?.status?.statusCategory?.key || '',
    }));
  return {
    issue: {
      key: data.key || issueKey,
      summary: f.summary || '',
      descriptionText: extractAdfText(f.description),
      status: f.status?.name || '',
      statusCategory: f.status?.statusCategory?.key || '',
      priority: f.priority?.name || '',
      labels: f.labels || [],
      assignee: f.assignee?.displayName || null,
      createdAt: f.created || null,
      updatedAt: f.updated || null,
      dueDate: f.duedate || null,
      blockers,
    },
    descriptionLinks: collectAdfLinks(f.description),
  };
}

async function fetchRemoteLinkUrls(issueKey) {
  try {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/issue/${issueKey}/remotelink`);
    if (!response.ok) return [];
    const links = await response.json();
    return (Array.isArray(links) ? links : [])
      .map((link) => ({
        url: link.object?.url || '',
        title: link.object?.title || '',
      }))
      .filter((link) => link.url);
  } catch {
    return [];
  }
}

async function fetchConfluencePage(pageId, fallbackTitle, url) {
  try {
    const response = await api
      .asUser()
      .requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=storage`, {
        headers: { Accept: 'application/json' },
      });
    if (!response.ok) {
      return {
        id: pageId,
        title: fallbackTitle || `Confluence page ${pageId}`,
        bodyText: '',
        updatedAt: null,
        url,
        readable: false,
      };
    }
    const page = await response.json();
    return {
      id: String(page.id || pageId),
      title: page.title || fallbackTitle || `Confluence page ${pageId}`,
      bodyText: stripHtml(page.body?.storage?.value || ''),
      updatedAt: page.version?.createdAt || page.createdAt || null,
      url,
      readable: true,
    };
  } catch {
    return {
      id: pageId,
      title: fallbackTitle || `Confluence page ${pageId}`,
      bodyText: '',
      updatedAt: null,
      url,
      readable: false,
    };
  }
}

/**
 * Fetch everything the drift engine needs for one issue.
 * Decision documents are discovered from (a) Jira remote links and
 * (b) Confluence links inside the issue description.
 */
export async function fetchIssueContext(issueKey) {
  const [{ issue, descriptionLinks }, remoteLinks] = await Promise.all([
    fetchIssue(issueKey),
    fetchRemoteLinkUrls(issueKey),
  ]);

  const candidates = new Map(); // pageId -> {title, url}
  for (const link of remoteLinks) {
    if (!isConfluenceUrl(link.url)) continue;
    const pageId = extractConfluencePageId(link.url);
    if (pageId && !candidates.has(pageId)) {
      candidates.set(pageId, { title: link.title, url: link.url });
    }
  }
  for (const url of descriptionLinks) {
    if (!isConfluenceUrl(url)) continue;
    const pageId = extractConfluencePageId(url);
    if (pageId && !candidates.has(pageId)) {
      candidates.set(pageId, { title: '', url });
    }
  }

  const documents = await Promise.all(
    [...candidates.entries()]
      .slice(0, 5) // keep the panel fast; five decision docs is plenty
      .map(([pageId, meta]) => fetchConfluencePage(pageId, meta.title, meta.url)),
  );

  return { issue, documents };
}
