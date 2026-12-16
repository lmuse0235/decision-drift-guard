# Codegeist 2026 — Official Rules Summary

Source: https://codegeist2026.devpost.com/rules (read 2026-12-14)
Overview: https://codegeist2026.devpost.com/

## Key dates
- Registration & Submission Period: 2026-10-27 09:00 PT – **2026-12-22 12:00 PT**
  = **2026-12-23 04:00 Asia/Taipei**. Internal target: submit by the evening of
  2026-12-22 Taipei time to keep a buffer.
- Judging: 2027-01-05 – 2027-02-03 PT. Winners announced on/about 2027-02-15 PT.
- Drafts may be saved on Devpost before the deadline; no changes after it ends
  (except sponsor-permitted fixes for IP/PII issues).

## Eligibility
- Individuals at/above the age of majority where they reside, teams, or
  organizations. One representative submits for a team/org.
- Excluded residents include Brazil, Quebec, Russia, Belarus, Crimea, Cuba,
  Iran, North Korea, Syria, Sudan, Myanmar, and OFAC-designated countries.
  **Taiwan is not excluded.**
- Atlassian/Devpost employees, judges, and conflicted parties are excluded.

## What to build
- A Forge app integrating at least one Atlassian product/capability (Jira,
  Confluence, Jira Service Management, Bitbucket, Teamwork Graph, Rovo).
- Categories: Apps for Software Teams / Business Teams / Specialized Industries.
  **This project: Apps for Software Teams.**
- Bonus prizes (US$1,500 each, 6 winners per type):
  - Best Agents (rovo:agent / rovo:agentConnector / rovo:skill + rovo:action)
  - **Best app with Atlassian MCP** — Forge app exposing tools via the Atlassian
    MCP server using the `rovo:mcp` module; may be combined with open-source
    skill.md files for third-party agents. **This is our bonus target.**
  - Best Teamwork Graph integration
  - Best Marketplace published app
- One submission can win at most **one Grand Prize + one Bonus Prize**.
- Grand prizes per category: 1st US$15,000, 2nd US$8,000, 3rd US$5,000.
  Participation swag pack for the first 300 eligible submissions.
- Project must be newly created, or an existing project updated/rebuilt on
  Forge after 2026-10-27 with a Forge manifest and at least one Forge module.
- Must install successfully in a judge's test environment via an installation
  link, run consistently, and function as depicted in video/text.
- Third-party SDKs/APIs/data only if authorized under their terms.

## Submission requirements
- Working Forge project meeting the above.
- **Installation link** for judges + complete setup/testing instructions for
  every configuration step and integration.
- Demo video: **under 5 minutes**, shows the project functioning, uploaded
  **publicly to YouTube**, link on the Devpost form. No third-party trademarks
  or copyrighted music/material without permission.
- Text description of features/functionality + explanation of how the project
  meets the main technology requirement.
- Select category and bonus prize(s); include bonus-specific write-up.
- All submission materials in **English** (or with English translation).
- Original work, solely owned by entrant, no IP violations. Contracting a
  third party for technical assistance is allowed if the submission is the
  entrant's work product/ideas and the entrant owns all rights. Open source is
  allowed if licenses are respected and the submission builds on it.

## AI use
- The official rules contain **no prohibition on AI tools / AI-generated code**
  (searched the rules text for "artificial intelligence" — no matches, and no
  AI clause in the IP/originality sections). The binding constraints are
  originality, sole ownership, and IP compliance. Devpost's general terms and
  any submission-form disclosure questions should still be answered honestly
  if asked.

## Judging criteria (Stage 2, equally weighted 20% each)
1. Technological Implementation — genuine, working, non-trivial; not a shallow
   wrapper or single hardcoded demo path.
2. Design — complete, coherent product experience.
3. Potential Impact — credible, specific real problem for a real audience.
4. Innovation/Idea — creative, novel, differentiated.
5. Presentation — video demonstrates end-to-end; pitch is clear.
Stage 1 is pass/fail viability + theme/API fit.

## Prize delivery notes
- Winner verification + affidavit/forms required; return within 10 business
  days. Monetary prize mailed or sent electronically to the entrant (or team
  representative) within 60 days of completed forms. Non-US winners may need
  Form W-8BEN. Winners pay their own taxes/fees.

## Forge technical notes (from Atlassian developer docs, read 2026-12-14)
- `rovo:mcp` is in Preview but fully supported; shorter deprecation windows
  possible. Requires Forge CLI >= 13.3.0 and Rovo activated on the site to
  expose tools to Rovo Studio agents.
- Manifest: `rovo:mcp` module has `key`, `name` (<= 30 chars), `tools` (list of
  action keys, max 50). Each tool is an `action` module with `function`,
  `actionVerb`, `description`, `inputs`. Read-only tools use `actionVerb: GET`.
- Apps defining `rovo:mcp` must define `app.rovo` metadata: `tag` (<= 8 chars),
  `description` (<= 100 chars), `keywords` (combined <= 50 chars).
- `jira:issuePanel` UI Kit module: `resource`, `resolver.function`,
  `render: native`, `title`, `icon`.
- Scopes used here: `read:jira-work` (issue data), `read:issue.remote-link:jira`
  (remote links), `read:page:confluence` (Confluence page content, REST v2
  `GET /wiki/api/v2/pages/{id}?body-format=storage`).
- Cross-product: declare `app.compatibility` with Jira required and Confluence
  optional; the app must be installed/connected on Confluence on the same site
  for Confluence API calls to succeed. The app degrades gracefully (metadata-
  only analysis + clear warning) when Confluence is not connected.
- Action handlers receive inputs directly on the payload (e.g.
  `const { issueKey } = payload`) and return a string to the agent.
  `api.asUser()` respects the invoking user's permissions.
- External (third-party MCP client) exposure is off by default; a site/org
  admin must enable it in Atlassian Administration. Not required for judging —
  Rovo Studio custom agents are the primary path.
