---
name: decision-drift-guard
description: Check whether a Jira issue still matches its linked Confluence decision document before starting, reviewing, or shipping work. Use when asked about decision drift, release readiness, stale specs, or go/no-go for an issue.
---

# Decision Drift Guard

Use the Decision Drift Guard MCP tools (exposed by the Forge app through the
Atlassian MCP server) whenever a user asks about the readiness or spec
consistency of a Jira issue.

## Tools

- **Check decision drift** (`check-decision-drift`, input: `issueKey`) —
  full report: 0–100 release-readiness score, verdict, every finding with
  evidence and a recommended fix.
- **Get release readiness** (`get-release-readiness`, input: `issueKey`) —
  short verdict with the top findings, for quick go/no-go answers.

## Procedure

1. Extract the issue key (for example `PAY-142`) from the user's request. If
   no key is given, ask for one — do not guess.
2. For "is it ready / can we ship / go or no-go" questions, call
   **Get release readiness** first.
3. For "why", "what drifted", "check against the decision/spec", or any
   follow-up, call **Check decision drift** and walk through the critical
   findings first.
4. Relay the score and verdict exactly as returned. Summarize findings in
   severity order and always include the recommended fix for critical items.
5. If the report says the decision document could not be read, tell the user
   the app needs its Confluence connection enabled on the site, or the page
   permissions checked — do not invent document contents.
6. Never claim an issue is ready when the verdict is NOT READY, even if the
   user is in a hurry. Offer the shortest path to green instead: fix the
   critical findings, then re-run the check.
