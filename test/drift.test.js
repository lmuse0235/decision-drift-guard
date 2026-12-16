import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeDrift,
  countAcceptanceCriteria,
  formatReportText,
} from '../src/lib/drift.js';
import {
  NOW,
  driftedIssue,
  driftedDocument,
  healthyIssue,
  healthyDocument,
} from './fixtures.js';

test('drifted issue scores low with the expected critical/warning findings', () => {
  const result = analyzeDrift({
    issue: driftedIssue,
    documents: [driftedDocument],
    now: NOW,
  });
  const codes = result.findings.map((f) => f.code);
  assert.equal(result.verdict, 'not-ready');
  assert.ok(result.score < 50, `expected score < 50, got ${result.score}`);
  assert.ok(codes.includes('stale-decision'), codes.join(','));
  assert.ok(codes.includes('numeric-contradiction'), codes.join(',')); // 30 vs 14 days
  assert.ok(codes.includes('open-blockers'), codes.join(','));
  assert.ok(codes.includes('vague-language'), codes.join(',')); // TBD
  assert.ok(result.metrics.acceptanceCriteriaCount >= 3);
  // Findings are sorted critical-first.
  assert.equal(result.findings[0].severity, 'critical');
});

test('healthy issue that matches its decision scores high', () => {
  const result = analyzeDrift({
    issue: healthyIssue,
    documents: [healthyDocument],
    now: NOW,
  });
  assert.ok(result.score >= 85, `expected score >= 85, got ${result.score}: ${JSON.stringify(result.findings)}`);
  assert.equal(result.grade, 'A');
  assert.ok(['ready', 'ready-with-warnings'].includes(result.verdict));
  assert.ok(result.positives.length >= 2);
});

test('no linked document and no acceptance criteria are critical', () => {
  const result = analyzeDrift({
    issue: {
      ...healthyIssue,
      descriptionText: 'Just build the thing.',
    },
    documents: [],
    now: NOW,
  });
  const codes = result.findings.map((f) => f.code);
  assert.ok(codes.includes('no-decision-doc'));
  assert.ok(codes.includes('missing-acceptance-criteria'));
  assert.equal(result.verdict, 'not-ready');
});

test('unreadable document degrades to a warning, not a crash', () => {
  const result = analyzeDrift({
    issue: healthyIssue,
    documents: [{ ...healthyDocument, readable: false, bodyText: '' }],
    now: NOW,
  });
  assert.ok(result.findings.some((f) => f.code === 'doc-unreadable'));
  assert.equal(result.metrics.readableDocumentCount, 0);
});

test('superseded decision document is critical', () => {
  const result = analyzeDrift({
    issue: healthyIssue,
    documents: [
      { ...healthyDocument, bodyText: 'This decision is superseded by PAY-200.' },
    ],
    now: NOW,
  });
  assert.ok(result.findings.some((f) => f.code === 'superseded-decision' && f.severity === 'critical'));
});

test('overdue open issue is critical; done issue is not penalized for it', () => {
  const overdue = analyzeDrift({
    issue: { ...healthyIssue, dueDate: '2026-12-01' },
    documents: [healthyDocument],
    now: NOW,
  });
  assert.ok(overdue.findings.some((f) => f.code === 'overdue'));

  const done = analyzeDrift({
    issue: { ...healthyIssue, dueDate: '2026-12-01', status: 'Done', statusCategory: 'done' },
    documents: [healthyDocument],
    now: NOW,
  });
  assert.ok(!done.findings.some((f) => f.code === 'overdue'));
  assert.equal(done.verdict, 'done');
});

test('countAcceptanceCriteria handles checkboxes, bullets, and GWT', () => {
  assert.equal(countAcceptanceCriteria('- [ ] a\n- [x] b').count, 2);
  assert.equal(
    countAcceptanceCriteria('Acceptance criteria:\n- first\n- second\n- third').count,
    3,
  );
  assert.equal(
    countAcceptanceCriteria('Given a merchant, when they refund, then it works.').count,
    1,
  );
  assert.equal(countAcceptanceCriteria('no criteria here').count, 0);
});

test('formatReportText renders score, verdict, and fixes; brief truncates', () => {
  const result = analyzeDrift({
    issue: driftedIssue,
    documents: [driftedDocument],
    now: NOW,
  });
  const full = formatReportText(result);
  assert.match(full, /PAY-142/);
  assert.match(full, /NOT READY/);
  assert.match(full, /Fix:/);
  const brief = formatReportText(result, { brief: true });
  assert.ok(brief.length < full.length);
  assert.match(brief, /Top findings:/);
});
