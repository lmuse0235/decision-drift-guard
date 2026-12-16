// Jira issue panel resolver.
import Resolver from '@forge/resolver';
import { fetchIssueContext } from './lib/fetch-context.js';
import { analyzeDrift } from './lib/drift.js';

const resolver = new Resolver();

resolver.define('getDriftReport', async ({ context }) => {
  const issueKey = context?.extension?.issue?.key;
  if (!issueKey) {
    return { error: 'No issue key in panel context.' };
  }
  try {
    const { issue, documents } = await fetchIssueContext(issueKey);
    return {
      issue: { key: issue.key, summary: issue.summary, status: issue.status },
      documents: documents.map((d) => ({
        title: d.title,
        url: d.url,
        readable: d.readable,
        updatedAt: d.updatedAt,
      })),
      report: analyzeDrift({ issue, documents }),
    };
  } catch (err) {
    return { error: err.message || 'Drift check failed.' };
  }
});

export const handler = resolver.getDefinitions();
