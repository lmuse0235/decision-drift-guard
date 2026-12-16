// rovo:mcp action handlers — the tools agents invoke through the Atlassian
// MCP server. Inputs arrive directly on the payload; the return value is the
// text the agent relays to the user. Both tools are read-only (actionVerb
// GET in the manifest) and run asUser(), so they respect the caller's own
// Jira/Confluence permissions.

import { fetchIssueContext } from './lib/fetch-context.js';
import { analyzeDrift, formatReportText } from './lib/drift.js';

function normalizeIssueKey(payload) {
  const raw = payload?.issueKey || payload?.inputs?.issueKey || '';
  return String(raw).trim().toUpperCase();
}

async function runCheck(payload, { brief }) {
  const issueKey = normalizeIssueKey(payload);
  if (!/^[A-Z][A-Z0-9_]+-\d+$/.test(issueKey)) {
    return 'Please provide a valid Jira issue key, for example PROJ-123.';
  }
  try {
    const { issue, documents } = await fetchIssueContext(issueKey);
    const result = analyzeDrift({ issue, documents });
    return formatReportText(result, { brief });
  } catch (err) {
    return `Decision Drift Guard could not check ${issueKey}: ${err.message}`;
  }
}

/** Full drift report with findings and fixes. */
export async function checkDecisionDrift(payload) {
  return runCheck(payload, { brief: false });
}

/** Short go/no-go verdict for quick agent answers. */
export async function getReleaseReadiness(payload) {
  return runCheck(payload, { brief: true });
}
