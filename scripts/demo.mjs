// Offline demo: runs the drift engine on the sample scenario used in the
// demo video. Usage: npm run demo
import { analyzeDrift, formatReportText } from '../src/lib/drift.js';
import {
  NOW,
  driftedIssue,
  driftedDocument,
  healthyIssue,
  healthyDocument,
} from '../test/fixtures.js';

console.log('=== Scenario 1: drifted issue (PAY-142) ===\n');
console.log(
  formatReportText(
    analyzeDrift({ issue: driftedIssue, documents: [driftedDocument], now: NOW }),
  ),
);
console.log('\n=== Scenario 2: healthy issue (PAY-150) ===\n');
console.log(
  formatReportText(
    analyzeDrift({ issue: healthyIssue, documents: [healthyDocument], now: NOW }),
  ),
);
