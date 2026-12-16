# Decision Drift Guard

**Your Jira issue says 30 days. Your decision doc says 14. Which one is the team building?**

Decision Drift Guard is an Atlassian Forge app that continuously checks a Jira
issue against its linked Confluence decision documents and reports *decision
drift* — the silent divergence between what was decided and what is being
built — as a 0–100 release-readiness score with concrete fixes.

Built for **Atlassian Codegeist 2026** (Apps for Software Teams + Best app
with Atlassian MCP bonus).

## What it checks

- **Missing or unreadable decision document** — no linked Confluence page, or
  a page the app cannot read.
- **Acceptance criteria** — missing, or too thin to define "done"
  (checkboxes, bullets under an acceptance-criteria heading, Given/When/Then).
- **Stale decisions** — the issue changed days/weeks after the decision page
  was last edited; decisions older than 90 days on still-open issues.
- **Scope-term coverage** — what percentage of the issue's key terms still
  appear in the decision document, and which terms went missing.
- **Out-of-scope leakage** — items the issue marks out of scope that the
  decision doc still treats as in scope.
- **Numeric contradictions** — conflicting values with units across the two
  documents (30 days vs 14 days, 99.9% vs 99%, …) and disjoint date sets.
- **Decision status** — draft/proposed (unapproved) or
  superseded/deprecated/rejected markers.
- **Delivery risks** — open blockers, unassigned active work, overdue or
  due-soon-with-critical-findings, vague language (TBD, ASAP, …).

Every finding carries a severity, an explanation with the actual evidence
(dates, values, missing terms), a recommended fix, and a score deduction, so
the score is fully explainable — no black box, no hardcoded demo path.

## Two surfaces, one engine

1. **Jira issue panel** (`jira:issuePanel`, UI Kit) — open any issue and see
   the score, verdict, linked documents, findings, and fixes in place.
2. **MCP tools for agents** (`rovo:mcp`) — the same analysis exposed through
   the Atlassian MCP server so Rovo Studio custom agents (and third-party
   MCP clients, when an admin enables them) can answer:
   - `check-decision-drift` — full report with findings and fixes.
   - `get-release-readiness` — short go/no-go verdict with top findings.

Both tools are read-only (`actionVerb: GET`) and run `asUser()`, so an agent
can only ever see what the invoking user can already see. An open-source
agent skill is included at `skills/decision-drift-guard/SKILL.md`.

## How it works

```
Jira issue ──► resolver / MCP action ──► fetch issue + remote links
                                              │
Confluence decision pages ◄── page ids from remote links + description links
                                              │
                              pure drift engine (src/lib/drift.js)
                                              │
                        score · verdict · findings · fixes
```

- Decision documents are discovered from Jira **remote links** and from
  Confluence links inside the issue description (ADF link marks / inline
  cards), then read via Confluence REST v2 (`body-format=storage`).
- The analysis engine (`src/lib/drift.js`, `src/lib/text.js`) is pure
  JavaScript with no Forge imports, so it is unit-tested offline with
  `node --test` (14 tests) and demoable without an Atlassian site:
  `npm run demo`.
- Scopes are read-only and minimal: `read:jira-work`,
  `read:issue.remote-link:jira`, `read:page:confluence`.
- Jira is the required app; Confluence is an optional connection on the same
  site. If Confluence is not connected, the app still runs and reports that
  the linked document could not be read instead of failing.

## Try it offline (no Atlassian account needed)

```bash
npm test       # 14 unit tests for the drift engine + text helpers
npm run demo   # prints full reports for a drifted and a healthy sample issue
```

## Install on a site (judges / reviewers)

1. Open the installation link provided in the Devpost submission and install
   **Decision Drift Guard** on your Jira site; approve the three read scopes.
2. In Atlassian Administration, connect the app to **Confluence** on the same
   site (optional app) so it can read linked decision pages.
3. Create or open a Jira issue and link a Confluence page to it
   (issue → Link → Confluence page, or paste the page URL into the
   description). For the full effect, use the sample scenario in
   `DEMO-SCRIPT.md` (issue text + decision page text are provided verbatim).
4. Open the issue and click **Decision Drift Guard** in the issue panel.
5. Optional, MCP: activate Rovo on the site, create a custom agent in Rovo
   Studio, add the **Check decision drift** and **Get release readiness**
   tools from Connected apps, publish the agent, and ask:
   *"Is PAY-142 ready to ship? Check its decision drift."*

## Project layout

```
manifest.yml                  Forge manifest (issue panel + rovo:mcp + actions)
src/index.js                  Issue-panel resolver
src/mcp.js                    rovo:mcp action handlers
src/lib/fetch-context.js      Jira/Confluence fetching (asUser)
src/lib/drift.js              Pure drift-analysis engine + report formatter
src/lib/text.js               ADF/HTML extraction, term & number analysis
src/frontend/index.jsx        UI Kit issue panel
test/                         node:test suites + sample fixtures
scripts/demo.mjs              Offline demo of the engine
skills/decision-drift-guard/  Open-source agent skill (SKILL.md)
RULES.md                      Codegeist rules + Forge notes used to build this
DEVPOST.md                    Submission copy draft
DEMO-SCRIPT.md                <5-minute demo video script + sample data
DEPLOY-CHECKLIST.md           Owner's step-by-step deploy/submit checklist
```

## Limitations & roadmap

- Term coverage is lexical, not semantic; an embedding-based comparison is
  the natural next step (Forge LLMs / Rovo).
- Confluence tiny links (`/wiki/x/…`) cannot be resolved to page ids offline;
  standard page URLs and remote links work.
- Planned: scheduled drift digests per project, a Confluence macro showing
  linked issues' readiness, and one-click "record superseding decision"
  actions (write scopes, opt-in).
