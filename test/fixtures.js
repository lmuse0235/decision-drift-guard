// Sample data mirroring the demo scenario in DEMO-SCRIPT.md, so the offline
// demo, the tests, and the recorded video all tell the same story.

export const NOW = new Date('2026-12-20T10:00:00Z');

/** A drifted issue: requirements moved, decision page did not. */
export const driftedIssue = {
  key: 'PAY-142',
  summary: 'Add refund window configuration for subscription billing',
  descriptionText: [
    'Merchants need a configurable refund window for subscription billing.',
    'The refund window must support 30 days by default and per-plan overrides.',
    'Acceptance criteria:',
    '- [ ] Merchant can set refund window between 1 and 90 days',
    '- [ ] Refunds outside the window are rejected with a clear error',
    '- [ ] Existing subscriptions keep the 30 days default',
    'Out of scope: partial refunds, chargeback automation',
    'Launch target 2027-01-15. Retention TBD.',
  ].join('\n'),
  status: 'In Progress',
  statusCategory: 'indeterminate',
  priority: 'High',
  labels: ['billing'],
  assignee: 'Alex Chen',
  createdAt: '2026-11-01T09:00:00Z',
  updatedAt: '2026-12-18T09:00:00Z',
  dueDate: '2026-12-22',
  blockers: [
    { key: 'PAY-139', status: 'In Review', statusCategory: 'indeterminate' },
  ],
};

export const driftedDocument = {
  id: '123456',
  title: 'Decision: Subscription refund policy',
  bodyText: [
    'Status: approved',
    'We decided the refund window is fixed at 14 days for all subscription',
    'billing plans. Partial refunds are handled manually by support.',
    'Chargeback automation will reuse the same refund window setting.',
    'Target rollout 2026-12-01 for 500 users in the pilot.',
  ].join('\n'),
  updatedAt: '2026-10-20T09:00:00Z',
  url: 'https://example.atlassian.net/wiki/spaces/PAY/pages/123456/Decision',
  readable: true,
};

/** A healthy issue that agrees with its decision document. */
export const healthyIssue = {
  key: 'PAY-150',
  summary: 'Subscription billing invoice PDF export',
  descriptionText: [
    'Merchants can export subscription billing invoices as PDF.',
    'Acceptance criteria:',
    '- [ ] Invoice PDF contains merchant name, tax id, and line items',
    '- [ ] Export completes within 5 seconds for 1000 invoices',
    '- [ ] Only billing admins can export invoices',
  ].join('\n'),
  status: 'In Progress',
  statusCategory: 'indeterminate',
  priority: 'Medium',
  labels: ['billing'],
  assignee: 'Alex Chen',
  createdAt: '2026-12-10T09:00:00Z',
  updatedAt: '2026-12-19T09:00:00Z',
  dueDate: '2027-01-10',
  blockers: [],
};

export const healthyDocument = {
  id: '123999',
  title: 'Decision: Invoice PDF export',
  bodyText: [
    'Status: approved',
    'Subscription billing invoices export as PDF with merchant name, tax id,',
    'and line items. Export must complete within 5 seconds for 1000 invoices.',
    'Only billing admins may export. Decided 2026-12-09.',
  ].join('\n'),
  updatedAt: '2026-12-18T09:00:00Z',
  url: 'https://example.atlassian.net/wiki/spaces/PAY/pages/123999/Decision',
  readable: true,
};
