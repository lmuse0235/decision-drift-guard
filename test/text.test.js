import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAdfText,
  collectAdfLinks,
  stripHtml,
  extractConfluencePageId,
  extractNumbersWithUnits,
  topTerms,
} from '../src/lib/text.js';

test('extractAdfText flattens paragraphs and list items with line breaks', () => {
  const adf = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Acceptance criteria:' }] },
      {
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '- [ ] first' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '- [ ] second' }] }] },
        ],
      },
    ],
  };
  const text = extractAdfText(adf);
  assert.match(text, /Acceptance criteria:/);
  assert.equal((text.match(/- \[ \]/g) || []).length, 2);
});

test('collectAdfLinks finds link marks and inline cards', () => {
  const adf = {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'decision',
            marks: [{ type: 'link', attrs: { href: 'https://x.atlassian.net/wiki/spaces/PAY/pages/42/Decision' } }],
          },
          { type: 'inlineCard', attrs: { url: 'https://x.atlassian.net/wiki/pages/viewpage.action?pageId=77' } },
        ],
      },
    ],
  };
  assert.deepEqual(collectAdfLinks(adf), [
    'https://x.atlassian.net/wiki/spaces/PAY/pages/42/Decision',
    'https://x.atlassian.net/wiki/pages/viewpage.action?pageId=77',
  ]);
});

test('extractConfluencePageId handles modern, legacy, and tiny links', () => {
  assert.equal(
    extractConfluencePageId('https://x.atlassian.net/wiki/spaces/PAY/pages/123456/Decision+Title'),
    '123456',
  );
  assert.equal(
    extractConfluencePageId('https://x.atlassian.net/wiki/pages/viewpage.action?pageId=987'),
    '987',
  );
  assert.equal(extractConfluencePageId('https://x.atlassian.net/wiki/x/AbCdEf'), null);
  assert.equal(extractConfluencePageId('https://example.com/not-confluence'), null);
});

test('stripHtml converts storage format to text', () => {
  const html = '<h2>Status: approved</h2><p>Refund window is <strong>14 days</strong>.</p><ul><li>one</li><li>two</li></ul>';
  const text = stripHtml(html);
  assert.match(text, /Status: approved/);
  assert.match(text, /14 days/);
  assert.ok(!text.includes('<'));
});

test('extractNumbersWithUnits normalizes units', () => {
  const nums = extractNumbersWithUnits('30 days, 99.9 percent, 500 users, 1 day');
  assert.deepEqual([...nums.get('days')].sort((a, b) => a - b), [1, 30]);
  assert.deepEqual([...nums.get('%')], [99.9]);
  assert.deepEqual([...nums.get('users')], [500]);
});

test('topTerms drops stopwords and short tokens', () => {
  const terms = topTerms('The refund window for subscription billing refunds');
  assert.ok(terms.includes('refund'));
  assert.ok(!terms.includes('the'));
  assert.ok(!terms.includes('for'));
});
