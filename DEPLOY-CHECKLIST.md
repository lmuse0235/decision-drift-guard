# Deploy & Submit Checklist — Decision Drift Guard (owner steps)

Deadline: **2026-12-23 04:00 Asia/Taipei** (2026-12-22 12:00 PT).
Internal target: **submit by the evening of 2026-12-22 Taipei time.**
Everything below that needs an account, a password, or a publish button is
yours to do personally; the code, copy, and scripts are already prepared in
this folder. Estimated total hands-on time: ~2.5–3.5 hours, spread over the
steps. Do steps 1–3 as early as possible — they unblock everything else.

## Step 0 — Local sanity check (10 min, any machine with Node ≥ 22)
- [ ] `cd workspace/competitions/codegeist-2026 && npm test` → 14 tests pass.
- [ ] `npm run demo` → drifted sample scores low / NOT READY, healthy sample
      scores 100 / READY.

## Step 1 — Accounts (30 min)
- [ ] Create/log in to a **Devpost** account, open
      https://codegeist2026.devpost.com/ and click **Join Hackathon**.
- [ ] Create a free **Atlassian Cloud developer site** (Jira + Confluence on
      the same site) via https://developer.atlassian.com/cloud/ — use a
      personal email you control. Note the site URL (`<name>.atlassian.net`).
- [ ] Make sure **Rovo is activated** on the site (needed to demo the MCP
      tools in Rovo Studio; free developer sites usually include it).

## Step 2 — Register the app and deploy (30–45 min)
- [ ] Install the Forge CLI (≥ 13.3.0): `npm install -g @forge/cli@latest`
- [ ] Log in: `forge login` (creates an API token in your Atlassian account;
      paste it into the CLI prompt — never share it in chat).
- [ ] In this folder: `npm install`
- [ ] Register this codebase as your app: `forge register`
      (name it "Decision Drift Guard"; the CLI writes the real `app.id` into
      `manifest.yml`, replacing the placeholder).
      - If `forge register` is unavailable in your CLI version, run
        `forge create decision-drift-guard --template jira-issue-panel-ui-kit`
        in a scratch folder, copy the generated `app.id` line into this
        folder's `manifest.yml`, and continue here.
- [ ] `forge lint` — fix anything it flags (expected: clean; scopes are
      already declared).
- [ ] `forge deploy`
- [ ] `forge install` → choose **Jira** → your dev site → approve scopes.
- [ ] Connect Confluence: `forge install` again → choose **Confluence** →
      same site. (Or connect it later in Atlassian Administration → Apps.)
      This optional connection is what lets the app read decision pages.

## Step 3 — Seed demo data and smoke-test (30 min)
- [ ] Create the Confluence decision page and the two Jira issues exactly as
      in `DEMO-SCRIPT.md` ("Sample data" section). Link page ↔ issue; add a
      "blocked by" link; set due date/priority/assignee as described.
- [ ] Open the drifted issue → **Decision Drift Guard** panel: confirm score,
      NOT READY verdict, and findings render. Screenshot for Devpost.
- [ ] Open the healthy issue: confirm high score / READY. Screenshot.
- [ ] If the panel says the document "could not be read": check the
      Confluence connection (Step 2) and page permissions, then re-run.
      The app is designed to degrade gracefully, but judges should see the
      full analysis, so fix this before recording.

## Step 4 — MCP agent setup (20 min)
- [ ] In Jira, open **Ask Rovo** → agent selector → **Create agent** → skip
      to manual setup.
- [ ] Tools → **Add tools** → Connected apps → Decision Drift Guard → add
      **Check decision drift** and **Get release readiness**.
- [ ] Name the agent (e.g. "Release Readiness Agent"), publish it, and test:
      "Is <drifted issue key> ready to ship? Check its decision drift."
      Confirm the agent calls the tool and relays score + verdict.

## Step 5 — Demo video (45–60 min)
- [ ] Follow `DEMO-SCRIPT.md` shot by shot (screen footage + English AI
      voiceover from the script; no copyrighted music).
- [ ] Keep it under 5 minutes (script targets ~3:45). Add captions.
- [ ] Upload to **YouTube as public**. Copy the link.

## Step 6 — Installation link for judges (10 min)
- [ ] In the Forge developer console / CLI, enable app sharing and generate
      the **installation link** ("Start sharing your app":
      https://developer.atlassian.com/platform/forge/distribute-your-apps/#start-sharing-your-app).
- [ ] Test the link in a private browser window: it should offer to install
      Decision Drift Guard on a Jira site. (Do not complete an install on a
      site you don't own.)

## Step 7 — Devpost submission (20 min, by 2026-12-22 evening Taipei)
- [ ] Create the submission; paste copy from `DEVPOST.md` (inspiration /
      what it does / how we built it / challenges / accomplishments /
      learned / what's next).
- [ ] Category: **Apps for Software Teams**. Bonus: **Best app with
      Atlassian MCP** (the MCP write-up is in `DEVPOST.md`).
- [ ] Add: YouTube link, installation link, testing instructions (in
      `DEVPOST.md`), screenshots from Step 3.
- [ ] Answer any AI-use / disclosure questions on the form honestly.
- [ ] Save a draft first, re-read once, then **Submit**. Confirm the
      "submitted" state on Devpost and keep the confirmation email.
- [ ] After submitting: do not change the submission after the deadline;
      keep the app deployed and the installation link alive through judging
      (2027-01-05 → 2027-02-03). Winners announced ~2027-02-15; if you win,
      return the affidavit/forms within 10 business days (W-8BEN for
      non-US winners).

## If something breaks
- `forge lint` scope complaints → run `forge lint --fix`, review the diff,
  redeploy, and `forge install --upgrade` for both Jira and Confluence.
- Panel blank/error → `forge logs` for the resolver error; most likely cause
  is the Confluence connection or page permissions.
- MCP tools not visible in Rovo Studio → confirm Rovo is activated, the app
  is installed on Jira, and you deployed after the manifest's `rovo:mcp`
  module was present; re-open the agent's Tools picker.
- Running out of time → the minimum viable submission is: deployed app +
  installation link + panel working on Jira + <5 min public video + Devpost
  copy. The MCP agent demo is the bonus differentiator — protect time for it,
  but never at the cost of missing the deadline.
