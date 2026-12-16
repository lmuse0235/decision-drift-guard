# Devpost Submission Draft — Decision Drift Guard

Category: **Apps for Software Teams**
Bonus prize: **Best app with Atlassian MCP**
Tagline: *Your Jira issue says 30 days. Your decision doc says 14. Decision
Drift Guard catches the divergence before you build the wrong thing.*

---

## Inspiration

Every software team has lived this: a decision is made and written down in
Confluence. Weeks later the Jira issue has quietly evolved — a number
changed here, a scope item crept in there — and nobody re-reads the decision
page. The team ships exactly what the issue says and exactly what the
decision forbade, and the mismatch surfaces in review, in QA, or in
production, where it is most expensive.

Atlassian's Teamwork Graph connects goals, work, people, and decisions — but
connection is not consistency. We wanted an app that treats the link between
an issue and its decision document as something to *verify*, not just to
display, and that gives agents the same verification as a tool.

## What it does

Decision Drift Guard checks a Jira issue against its linked Confluence
decision documents and produces an explainable 0–100 release-readiness score
with a verdict (READY / READY WITH WARNINGS / NOT READY) and concrete fixes.

It detects, with evidence for every finding:

- missing or unreadable decision documents;
- missing or thin acceptance criteria (checkboxes, criteria sections,
  Given/When/Then);
- stale decisions — the issue changed long after the decision page was
  edited, or the decision is 90+ days old on an open issue;
- scope drift — the share of the issue's key terms still present in the
  decision doc, the missing terms by name, and out-of-scope items leaking
  back in;
- numeric contradictions — 30 days vs 14 days, 99.9% vs 99% — and disjoint
  milestone dates;
- unapproved (draft/proposed) or superseded/deprecated decisions;
- delivery risks: open blockers, unassigned active work, overdue issues,
  and vague language like TBD.

The same engine is exposed two ways: a **Jira issue panel** for humans, and
**two read-only MCP tools** (`check-decision-drift`,
`get-release-readiness`) via the `rovo:mcp` module, so a Rovo Studio agent
can answer "Is PAY-142 ready to ship?" with the score, the verdict, and the
top blocking findings. An open-source `SKILL.md` teaches third-party agents
when and how to call the tools.

## How we built it

- **Forge app** with a `jira:issuePanel` UI Kit frontend, a resolver
  backend, and a `rovo:mcp` module whose two `action` tools are read-only
  (`actionVerb: GET`) and run `asUser()`, so agents inherit the caller's
  exact Jira/Confluence permissions.
- Decision documents are discovered from Jira **remote links** and from
  Confluence links inside the issue description (ADF link marks and inline
  cards), then read through Confluence REST v2 storage format.
- The analysis core is a **pure, deterministic engine** (no Forge imports):
  ADF/HTML text extraction, term-frequency coverage, number-with-unit
  contradiction detection, date and freshness arithmetic, and weighted,
  per-finding score deductions. Because it is pure, it is covered by 14
  offline unit tests (`node --test`) and an offline demo (`npm run demo`)
  that reproduces the exact scenario from our video.
- Minimal read-only scopes: `read:jira-work`,
  `read:issue.remote-link:jira`, `read:page:confluence`. Jira is the
  required app, Confluence an optional connection on the same site; without
  the Confluence connection the app degrades gracefully and says so instead
  of failing.

**Main technology requirement:** the project is a Forge app integrating Jira
(issue panel + REST), Confluence (decision-page reads), and Rovo via the
`rovo:mcp` module exposing tools through the Atlassian MCP server.

**MCP bonus write-up:** the manifest declares a `rovo:mcp` module
("Decision Drift MCP") exposing two actions as MCP tools with
agent-oriented names, descriptions, and typed inputs. The tools are designed
for agent decision-making: one returns the full evidence-backed report, the
other a short go/no-go verdict. They are read-only and permission-scoped via
`asUser()`. The repo also ships an open-source skill
(`skills/decision-drift-guard/SKILL.md`) so third-party MCP clients know when
to call them and how to relay verdicts faithfully.

## Challenges we ran into

- **Cross-product data access.** Reading Confluence from a Jira-first Forge
  app requires the multi-app compatibility model (Jira required, Confluence
  optional, same site) and graceful degradation when the optional connection
  is missing — a judge who installs only on Jira still gets a working,
  honest result instead of an error.
- **Finding the decision doc.** Teams link decisions three different ways
  (remote links, description links, inline cards) and Confluence URLs come
  in modern and legacy shapes; the app normalizes all of them to page ids.
- **Explainable scoring.** A single opaque number would not survive a
  standup. Every deduction is attached to a named finding with the actual
  evidence — the two conflicting values, the exact day gap, the missing
  terms — so a team can argue with the finding, not the score.
- **Agent-safe tool design.** MCP tools that read work data must be
  read-only, permission-scoped, and return text an agent can relay without
  inventing details; the brief/full report split exists for that reason.

## Accomplishments that we're proud of

- One engine, two surfaces: the panel and the MCP tools can never disagree,
  because they run the identical analysis.
- The drift checks catch the failures we actually see in the wild — the
  changed number, the stale page, the superseded decision still linked from
  active work — not just missing fields.
- Fully testable offline: 14 unit tests plus a demo script reproduce the
  video scenario without an Atlassian site.
- Zero write scopes. The app cannot modify your Jira or Confluence data.

## What we learned

- The `rovo:mcp` module makes Forge actions first-class agent tools with
  very little ceremony — the hard part is writing tool descriptions an agent
  can route on, and returns it can relay faithfully.
- Multi-app compatibility (required + optional Atlassian apps) is the key
  that unlocks genuine Jira↔Confluence context apps on Forge.
- Deterministic checks beat vibes for readiness: teams trust a finding that
  quotes both documents over an AI summary that might hallucinate agreement.

## What's next

- Semantic (embedding-based) scope comparison alongside the lexical checks,
  using Forge LLMs/Rovo.
- A Confluence macro showing the readiness of every issue linked to a
  decision page, and scheduled per-project drift digests.
- Opt-in write actions: "record superseding decision" and "sync acceptance
  criteria to the decision page" from the panel and as MCP tools.
- Marketplace listing after Codegeist.

## Testing instructions for judges

1. Install from the installation link on your Jira site; approve the three
   read scopes. Then connect the app to Confluence on the same site
   (Atlassian Administration → Apps) so it can read decision pages.
2. Create a Confluence page titled "Decision: Subscription refund policy"
   with the sample text in `DEMO-SCRIPT.md`, and a Jira issue with the
   sample issue text; link the page to the issue. (Any issue + linked page
   works — the sample just reproduces the video's drifted scenario.)
3. Open the issue → **Decision Drift Guard** panel: expect a low score,
   NOT READY, with stale-decision, numeric-contradiction, and blocker
   findings. Fix the page (14 → 30 days, fresh edit) and re-run to watch the
   score recover.
4. MCP: activate Rovo, create a Rovo Studio custom agent, add the
   **Check decision drift** and **Get release readiness** tools from
   Connected apps, publish, and ask "Is <issue key> ready to ship?"
