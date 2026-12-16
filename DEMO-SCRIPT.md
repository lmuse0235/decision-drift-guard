# Demo Video Script — Decision Drift Guard (< 5 minutes)

Target runtime ≈ 3:30. English AI voiceover over real screen footage of the
installed app. No copyrighted music; use silence or a license-free track.
Record at 1080p, browser zoom ~110%, hide bookmarks/personal tabs.

## Sample data to create on the dev site first (verbatim)

**Confluence page** — title: `Decision: Subscription refund policy`
Body:
> Status: approved
>
> We decided the refund window is fixed at 14 days for all subscription
> billing plans. Partial refunds are handled manually by support.
> Chargeback automation will reuse the same refund window setting.
> Target rollout 2026-12-01 for 500 users in the pilot.

(If possible, create this page a few weeks before recording — or accept that
the "stale decision" finding depends on edit dates; the numeric
contradiction, scope leakage, and blocker findings appear regardless. To
force staleness on a fresh site, edit the issue after creating the page and
mention the day gap the panel actually shows.)

**Jira issue** — summary: `Add refund window configuration for subscription billing`
Description:
> Merchants need a configurable refund window for subscription billing.
> The refund window must support 30 days by default and per-plan overrides.
>
> Acceptance criteria:
> - [ ] Merchant can set refund window between 1 and 90 days
> - [ ] Refunds outside the window are rejected with a clear error
> - [ ] Existing subscriptions keep the 30 days default
>
> Out of scope: partial refunds, chargeback automation
>
> Launch target 2027-01-15. Retention TBD.

Set due date to tomorrow, priority High, assign it to yourself, link the
Confluence page to the issue, and add a "blocked by" link to any open issue.

**Second (healthy) issue** for the contrast shot — summary:
`Subscription billing invoice PDF export`, description and decision page as
in `test/fixtures.js` (`healthyIssue` / `healthyDocument`).

## Script (voiceover + screen)

**[0:00–0:25] The problem**
Screen: Jira issue PAY-142 open; cursor highlights "30 days" in the
description, then cuts to the Confluence decision page highlighting
"14 days".
VO: "Your Jira issue says the refund window is thirty days. Your decision
document says fourteen. Which one is your team building? Decisions drift —
issues evolve, pages don't — and the mismatch usually surfaces in review,
or in production. Decision Drift Guard catches it in the issue itself."

**[0:25–1:20] The panel**
Screen: back on the issue; click **Decision Drift Guard** panel. Slowly
scroll: score, NOT READY verdict, metrics line, linked document, findings.
VO: "Open the issue, and the panel scores release readiness from zero to a
hundred — with evidence for every deduction. This issue is not ready: the
decision page hasn't been touched since long before the issue last changed;
the refund window contradicts itself, thirty days here, fourteen there;
items the issue calls out of scope are still in the decision; there's an
open blocker, a TBD, and a due date tomorrow. Each finding explains itself
and tells you the fix."

**[1:20–2:00] Fix and re-check**
Screen: edit the Confluence page (14 → 30 days, remove partial-refund /
chargeback lines), save; back to the issue, click **Re-run check**; score
jumps up.
VO: "Fix the decision — align the number, drop the out-of-scope items — and
re-run. The score recovers immediately, because the check reads the live
issue and the live page every time. Nothing is cached, nothing is hardcoded:
the same engine is covered by fourteen offline unit tests."

**[2:00–2:35] The healthy contrast**
Screen: open the invoice-export issue; panel shows high score / READY,
positives list.
VO: "When the issue and the decision agree, you get the opposite: a high
score, full scope-term coverage, approved decision, clear acceptance
criteria. Ship with confidence — literally."

**[2:35–3:25] MCP tools for agents**
Screen: Rovo side panel → custom agent with the two tools added; type
"Is PAY-142 ready to ship? Check its decision drift." Show the agent calling
the tool and answering with score, verdict, top findings. Then ask
"Give me the full drift report" briefly.
VO: "And because teams now work through agents, the same engine is exposed
as MCP tools through the rovo:mcp module. Ask your Rovo agent if an issue is
ready to ship, and it calls Decision Drift Guard — read-only, and scoped to
exactly what you can already see. There's also an open-source skill so
third-party agents know when to call it."

**[3:25–3:45] Close**
Screen: panel score + verdict; end card with app name and tagline.
VO: "Decision Drift Guard: verify the link between what you decided and what
you're building — in Jira, and in every agent that works beside you."

## Recording checklist
- [ ] Dev site seeded with both sample issues + decision pages, app installed
      on Jira and connected to Confluence, Rovo agent published with tools.
- [ ] Dry-run the panel once so first-load latency isn't in the recording.
- [ ] Voiceover generated from the VO text above; check pronunciation of
      "rovo:mcp" (say "Rovo M-C-P").
- [ ] Final cut < 5:00 (target ~3:45), captions on, uploaded **public** to
      YouTube, link pasted into Devpost.
