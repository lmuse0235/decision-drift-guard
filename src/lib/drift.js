// Decision-drift analysis engine.
//
// Pure functions only — no Forge, no network. The Forge backend fetches a
// Jira issue plus its linked Confluence decision documents and passes plain
// objects in; the same code is exercised offline by test/drift.test.js.
//
// Input shapes:
//   issue:     { key, summary, descriptionText, status, statusCategory,
//                priority, labels[], assignee, createdAt, updatedAt,
//                dueDate, blockers: [{ key, status, statusCategory }] }
//   documents: [{ id, title, bodyText, updatedAt, url, readable }]
//   now:       Date (injectable for tests)
//
// Output: { score 0-100, grade, verdict, findings[], positives[], metrics{} }
// Each finding: { code, severity: critical|warning|info, title, detail,
//                 recommendation, deduction }

import {
  topTerms,
  extractNumbersWithUnits,
  extractDates,
  daysBetween,
} from './text.js';

const SEVERITY_ORDER = { critical: 0, warning: 1, info: 2 };
const DONE_CATEGORIES = new Set(['done', 'complete', 'completed']);
const VAGUE_TERMS = [
  'tbd', 'todo', 'to be decided', 'as soon as possible', 'asap',
  'user-friendly', 'user friendly', 'fast enough', 'etc.', 'somehow',
  'maybe', 'probably', 'in the future',
];

function isDone(status, statusCategory) {
  const cat = String(statusCategory || '').toLowerCase();
  if (DONE_CATEGORIES.has(cat)) return true;
  return /^(done|closed|resolved|complete)/i.test(String(status || ''));
}

/** Count acceptance-criteria items: checkbox lines, Given/When/Then blocks,
 *  or bullets under an "acceptance criteria" heading. */
export function countAcceptanceCriteria(text) {
  if (!text) return { count: 0, hasSection: false };
  const lower = text.toLowerCase();
  const hasSection = /acceptance criteria/.test(lower);
  let count = 0;
  count += (text.match(/-\s*\[[ xX]\]/g) || []).length;
  count += (text.match(/\bgiven\b[\s\S]{0,200}?\bwhen\b[\s\S]{0,200}?\bthen\b/gi) || []).length;
  if (hasSection) {
    const section = lower.split('acceptance criteria')[1] || '';
    const lines = section.split('\n').slice(0, 30);
    for (const line of lines) {
      if (/^\s*(?:[-*•]|\d+[.)])\s+\S/.test(line) && !/-\s*\[[ xX]\]/.test(line)) count += 1;
    }
  }
  return { count, hasSection };
}

/** Terms listed under an "out of scope" heading in the issue. If the decision
 *  doc still talks about them as in-scope work, scope has drifted. */
export function outOfScopeTerms(text) {
  if (!text) return [];
  const match = text.toLowerCase().match(/out of scope[:\s]*([\s\S]{0,600})/);
  if (!match) return [];
  const section = match[1].split(/\n\s*\n/)[0];
  return topTerms(section, 12);
}

export function analyzeDrift({ issue, documents = [], now = new Date() }) {
  const findings = [];
  const positives = [];
  const add = (code, severity, title, detail, recommendation, deduction) =>
    findings.push({ code, severity, title, detail, recommendation, deduction });

  const readableDocs = documents.filter((d) => d.readable && d.bodyText);
  const docText = readableDocs.map((d) => `${d.title}\n${d.bodyText}`).join('\n');
  const issueText = `${issue.summary || ''}\n${issue.descriptionText || ''}`;
  const done = isDone(issue.status, issue.statusCategory);

  // --- 1. Is there a decision document at all? ---------------------------
  if (documents.length === 0) {
    add(
      'no-decision-doc', 'critical',
      'No linked decision document',
      'This issue has no linked Confluence decision page, so there is no recorded decision to build against.',
      'Link the decision/spec page to the issue (Jira remote link or a link in the description), or write the decision down before starting.',
      25,
    );
  } else if (readableDocs.length === 0) {
    add(
      'doc-unreadable', 'warning',
      'Linked decision document could not be read',
      `${documents.length} linked page(s) found, but none could be read. The app may not be connected to Confluence on this site, or the page is restricted.`,
      'Connect Decision Drift Guard to Confluence on this site (admin: Apps), or check page permissions, then re-run the check.',
      10,
    );
  } else {
    positives.push(`${readableDocs.length} linked decision document(s) readable: ${readableDocs.map((d) => d.title).join(', ')}`);
  }

  // --- 2. Acceptance criteria --------------------------------------------
  const ac = countAcceptanceCriteria(issue.descriptionText || '');
  if (ac.count === 0) {
    add(
      'missing-acceptance-criteria', 'critical',
      'No acceptance criteria',
      'The issue description contains no acceptance criteria, checkboxes, or Given/When/Then scenarios. "Done" is undefined, so drift cannot be detected at review time.',
      'Add an "Acceptance criteria" section with testable checkbox items before implementation starts.',
      20,
    );
  } else if (ac.count < 2) {
    add(
      'thin-acceptance-criteria', 'warning',
      'Only one acceptance criterion',
      'A single criterion rarely covers error paths and edge cases.',
      'Add criteria for failure modes, permissions, and empty states.',
      8,
    );
  } else {
    positives.push(`${ac.count} acceptance criteria found on the issue.`);
  }

  // --- 3. Decision freshness vs issue activity ---------------------------
  let daysSinceDocUpdate = null;
  if (readableDocs.length > 0) {
    const latestDoc = readableDocs
      .map((d) => new Date(d.updatedAt).getTime())
      .filter((t) => !Number.isNaN(t))
      .sort((a, b) => b - a)[0];
    if (latestDoc) {
      daysSinceDocUpdate = daysBetween(now, new Date(latestDoc));
      const issueUpdated = issue.updatedAt ? new Date(issue.updatedAt).getTime() : null;
      if (issueUpdated && issueUpdated > latestDoc) {
        const gapDays = Math.floor((issueUpdated - latestDoc) / 86400000);
        if (gapDays > 30) {
          add(
            'stale-decision', 'critical',
            'Issue changed long after the decision was written',
            `The issue was updated ${gapDays} days after the latest decision-doc edit. Requirements have likely moved without the decision being revisited.`,
            'Re-confirm the decision with its owner and update the page, or record a superseding decision.',
            18,
          );
        } else if (gapDays > 7) {
          add(
            'stale-decision', 'warning',
            'Issue is newer than the decision document',
            `The issue was updated ${gapDays} days after the latest decision-doc edit.`,
            'Check whether the recent issue changes still match the decision; update the page if they do not.',
            12,
          );
        }
      }
      if (!done && daysSinceDocUpdate > 90) {
        add(
          'old-decision', 'warning',
          'Decision document is over 90 days old',
          `Latest decision-doc edit was ${daysSinceDocUpdate} days ago and the issue is still open.`,
          'Re-validate assumptions (APIs, pricing, ownership) that may have changed since the decision.',
          8,
        );
      }
    }
  }

  // --- 4. Keyword coverage: does the doc still talk about this issue? ----
  let termCoverage = null;
  let missingTerms = [];
  if (readableDocs.length > 0) {
    const issueTerms = topTerms(issueText, 30);
    if (issueTerms.length >= 5) {
      const docLower = docText.toLowerCase();
      const covered = issueTerms.filter((t) => docLower.includes(t));
      missingTerms = issueTerms.filter((t) => !docLower.includes(t)).slice(0, 8);
      termCoverage = covered.length / issueTerms.length;
      if (termCoverage < 0.35) {
        add(
          'low-term-coverage', 'critical',
          'Decision document barely mentions this issue\'s scope',
          `Only ${Math.round(termCoverage * 100)}% of the issue's key terms appear in the linked document. Missing: ${missingTerms.join(', ')}. The link may point at the wrong page, or scope has been rewritten.`,
          'Verify the linked page is the governing decision; if scope changed, update the decision or link the new one.',
          18,
        );
      } else if (termCoverage < 0.55) {
        add(
          'low-term-coverage', 'warning',
          'Partial scope overlap with decision document',
          `${Math.round(termCoverage * 100)}% of the issue's key terms appear in the linked document. Missing: ${missingTerms.join(', ')}.`,
          'Confirm the uncovered terms are intentional additions and record them in the decision page.',
          10,
        );
      } else {
        positives.push(`Decision document covers ${Math.round(termCoverage * 100)}% of the issue's key terms.`);
      }
    }
  }

  // --- 5. Out-of-scope leakage -------------------------------------------
  if (readableDocs.length > 0) {
    const oos = outOfScopeTerms(issue.descriptionText || '');
    const leaked = oos.filter((t) => docText.toLowerCase().includes(t));
    if (leaked.length >= 2) {
      add(
        'scope-leakage', 'warning',
        'Out-of-scope items appear in the decision document',
        `The issue marks these as out of scope, but the decision doc still discusses them: ${leaked.slice(0, 6).join(', ')}.`,
        'Align the two: either bring the items into scope explicitly or remove them from the decision.',
        8,
      );
    }
  }

  // --- 6. Numeric contradictions ------------------------------------------
  if (readableDocs.length > 0) {
    const issueNums = extractNumbersWithUnits(issueText);
    const docNums = extractNumbersWithUnits(docText);
    let contradictions = 0;
    for (const [unit, values] of issueNums.entries()) {
      const docValues = docNums.get(unit);
      if (!docValues) continue;
      const onlyIssue = [...values].filter((v) => !docValues.has(v));
      const onlyDoc = [...docValues].filter((v) => !values.has(v));
      if (onlyIssue.length > 0 && onlyDoc.length > 0 && contradictions < 2) {
        contradictions += 1;
        add(
          'numeric-contradiction', 'warning',
          `Conflicting ${unit} values between issue and decision`,
          `Issue says ${[...values].join(', ')} ${unit}; decision doc says ${[...docValues].join(', ')} ${unit}.`,
          'Decide which value governs and update the other document before building to the wrong number.',
          10,
        );
      }
    }
    const issueDates = extractDates(issueText);
    const docDates = extractDates(docText);
    if (issueDates.size > 0 && docDates.size > 0) {
      const shared = [...issueDates].filter((d) => docDates.has(d));
      if (shared.length === 0) {
        add(
          'date-mismatch', 'info',
          'No shared dates between issue and decision document',
          `Issue dates: ${[...issueDates].join(', ')}. Decision dates: ${[...docDates].join(', ')}.`,
          'Check that deadlines/milestones in both places describe the same plan.',
          4,
        );
      }
    }
  }

  // --- 7. Decision status markers -----------------------------------------
  if (readableDocs.length > 0) {
    const lower = docText.toLowerCase();
    if (/\b(superseded|deprecated|obsolete|rejected)\b/.test(lower)) {
      add(
        'superseded-decision', 'critical',
        'Decision document is marked superseded/deprecated',
        'The linked page contains superseded/deprecated/rejected markers, so it may no longer govern this work.',
        'Link the current decision page instead, and note the change on the issue.',
        20,
      );
    } else if (/status[:\s]+(draft|proposed|in review)/.test(lower)) {
      add(
        'unapproved-decision', 'warning',
        'Decision is still draft/proposed',
        'The linked decision has not been marked approved/accepted yet.',
        'Get the decision approved before committing implementation time.',
        8,
      );
    } else if (/\b(approved|accepted|decided)\b/.test(lower)) {
      positives.push('Decision document is marked approved/accepted.');
    }
  }

  // --- 8. Blockers, ownership, due date -----------------------------------
  const openBlockers = (issue.blockers || []).filter(
    (b) => !isDone(b.status, b.statusCategory),
  );
  if (openBlockers.length > 0 && !done) {
    add(
      'open-blockers', 'critical',
      `${openBlockers.length} open blocker(s)`,
      `Blocked by: ${openBlockers.map((b) => `${b.key} (${b.status})`).join(', ')}.`,
      'Resolve or re-sequence blockers before treating this issue as release-ready.',
      15,
    );
  }

  if (!issue.assignee && !done && /progress|selected|review/i.test(issue.status || '')) {
    add(
      'unassigned-active', 'warning',
      'Active issue has no assignee',
      `Status is "${issue.status}" but nobody owns the issue.`,
      'Assign an owner so drift findings have someone to act on them.',
      8,
    );
  }

  if (!done && issue.dueDate) {
    const due = new Date(issue.dueDate);
    const daysToDue = Math.floor((due.getTime() - now.getTime()) / 86400000);
    if (daysToDue < 0) {
      add(
        'overdue', 'critical',
        'Issue is overdue',
        `Due date ${issue.dueDate} has passed and the issue is not done.`,
        'Re-plan the date explicitly; silent slippage is how decisions go stale.',
        15,
      );
    } else if (daysToDue <= 3 && findings.some((f) => f.severity === 'critical')) {
      add(
        'due-soon-with-criticals', 'warning',
        'Due within 3 days with critical drift findings',
        `Due in ${daysToDue} day(s) while critical findings are open.`,
        'Fix the critical findings first or move the date — shipping against a drifted decision is the expensive option.',
        6,
      );
    }
  } else if (!done && !issue.dueDate && /high|highest/i.test(issue.priority || '')) {
    add(
      'no-due-date-high-priority', 'warning',
      'High-priority issue has no due date',
      'Without a date, staleness checks have nothing to anchor to.',
      'Set a due date or downgrade the priority to match reality.',
      5,
    );
  }

  // --- 9. Vague language ----------------------------------------------------
  const vagueHits = VAGUE_TERMS.filter((t) =>
    issueText.toLowerCase().includes(t),
  );
  if (vagueHits.length > 0 && !done) {
    add(
      'vague-language', 'warning',
      'Vague language in the issue',
      `Found: ${vagueHits.slice(0, 5).join(', ')}. Undefined terms become drift at implementation time.`,
      'Replace vague terms with measurable values or explicit decisions.',
      Math.min(9, vagueHits.length * 3),
    );
  }

  // --- Score ----------------------------------------------------------------
  const totalDeduction = findings.reduce((sum, f) => sum + f.deduction, 0);
  const score = Math.max(0, 100 - totalDeduction);
  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D';
  const hasCritical = findings.some((f) => f.severity === 'critical');
  const verdict = done
    ? 'done'
    : hasCritical || score < 50
      ? 'not-ready'
      : findings.length > 0
        ? 'ready-with-warnings'
        : 'ready';

  findings.sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      b.deduction - a.deduction,
  );

  return {
    issueKey: issue.key,
    score,
    grade,
    verdict,
    findings,
    positives,
    metrics: {
      documentCount: documents.length,
      readableDocumentCount: readableDocs.length,
      acceptanceCriteriaCount: ac.count,
      termCoverage: termCoverage === null ? null : Math.round(termCoverage * 100),
      missingTerms,
      daysSinceDocUpdate,
      openBlockerCount: openBlockers.length,
    },
    checkedAt: now.toISOString(),
  };
}

/** Human/agent-readable report. MCP tools return this string; the issue
 *  panel renders the structured object instead. */
export function formatReportText(result, { brief = false } = {}) {
  const verdictLabel = {
    ready: 'READY',
    'ready-with-warnings': 'READY WITH WARNINGS',
    'not-ready': 'NOT READY',
    done: 'DONE',
  }[result.verdict];
  const lines = [
    `Decision Drift Guard — ${result.issueKey}`,
    `Release readiness: ${result.score}/100 (grade ${result.grade}) — ${verdictLabel}`,
  ];
  const shown = brief ? result.findings.slice(0, 3) : result.findings;
  if (shown.length === 0) {
    lines.push('No drift findings. The issue and its decision document agree.');
  } else {
    lines.push('', brief ? 'Top findings:' : 'Findings:');
    for (const f of shown) {
      lines.push(`- [${f.severity.toUpperCase()}] ${f.title}: ${f.detail}`);
      if (!brief) lines.push(`  Fix: ${f.recommendation}`);
    }
    if (brief && result.findings.length > shown.length) {
      lines.push(`- …and ${result.findings.length - shown.length} more finding(s). Run the full check for details.`);
    }
  }
  if (!brief && result.positives.length > 0) {
    lines.push('', 'What looks good:');
    for (const p of result.positives) lines.push(`- ${p}`);
  }
  return lines.join('\n');
}
