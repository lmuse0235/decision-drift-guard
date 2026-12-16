// Pure text helpers shared by the Forge backend and the offline tests.
// No Forge imports here on purpose: everything in src/lib is unit-testable
// with plain Node.

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'will', 'should',
  'must', 'when', 'then', 'given', 'into', 'have', 'has', 'are', 'was',
  'were', 'been', 'being', 'they', 'them', 'their', 'there', 'these',
  'those', 'than', 'then', 'also', 'only', 'over', 'under', 'after',
  'before', 'about', 'which', 'while', 'where', 'what', 'your', 'yours',
  'our', 'ours', 'you', 'user', 'users', 'issue', 'task', 'story', 'work',
  'need', 'needs', 'want', 'make', 'made', 'using', 'used', 'use', 'via',
  'per', 'each', 'any', 'all', 'not', 'but', 'can', 'could', 'would',
  'acceptance', 'criteria', 'criterion', 'description', 'summary',
]);

/** Extract plain text from an Atlassian Document Format (ADF) node tree. */
export function extractAdfText(node) {
  if (!node || typeof node !== 'object') return '';
  const parts = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'text' && typeof n.text === 'string') parts.push(n.text);
    if (n.type === 'hardBreak') parts.push('\n');
    if (Array.isArray(n.content)) {
      n.content.forEach(walk);
      // Block-level nodes get a line break so list items / paragraphs stay
      // separable for the acceptance-criteria counter.
      if (['paragraph', 'listItem', 'heading', 'tableRow'].includes(n.type)) {
        parts.push('\n');
      }
    }
  };
  walk(node);
  return parts.join(' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}

/** Collect hyperlink hrefs from an ADF tree (decision docs are often linked
 *  directly in the issue description instead of as remote links). */
export function collectAdfLinks(node) {
  const links = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n.marks)) {
      for (const mark of n.marks) {
        if (mark.type === 'link' && mark.attrs?.href) links.push(mark.attrs.href);
      }
    }
    if (n.type === 'inlineCard' && n.attrs?.url) links.push(n.attrs.url);
    if (Array.isArray(n.content)) n.content.forEach(walk);
  };
  walk(node);
  return links;
}

/** Strip Confluence storage-format XHTML down to readable text. */
export function stripHtml(html) {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|li|tr|h[1-6]|div)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

/**
 * Parse a Confluence page id out of the URL shapes Jira remote links and
 * description links actually contain:
 *   .../wiki/spaces/ENG/pages/123456/Decision+Title
 *   .../wiki/pages/viewpage.action?pageId=123456
 *   .../wiki/x/AbCdEf            (tiny link — cannot resolve offline, null)
 */
export function extractConfluencePageId(url) {
  if (!url || typeof url !== 'string') return null;
  const byPath = url.match(/\/pages\/(\d+)(?:\/|$|\?)/);
  if (byPath) return byPath[1];
  const byQuery = url.match(/[?&]pageId=(\d+)/);
  if (byQuery) return byQuery[1];
  return null;
}

export function isConfluenceUrl(url) {
  return typeof url === 'string' && /\/wiki\//.test(url);
}

/** Significant lowercase terms (length >= 4, no stopwords), with counts. */
export function termFrequencies(text) {
  const freq = new Map();
  if (!text) return freq;
  const tokens = String(text).toLowerCase().match(/[a-z][a-z0-9-]{2,}/g) || [];
  for (const raw of tokens) {
    const term = raw.replace(/^-+|-+$/g, '');
    if (term.length < 4 || STOPWORDS.has(term)) continue;
    freq.set(term, (freq.get(term) || 0) + 1);
  }
  return freq;
}

/** Top significant terms of a text, most frequent first. */
export function topTerms(text, limit = 40) {
  return [...termFrequencies(text).entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([term]) => term);
}

const UNIT_PATTERN =
  /(\d+(?:\.\d+)?)\s*(%|percent|days?|hours?|minutes?|seconds?|ms|weeks?|months?|users?|requests?|usd|dollars?|mb|gb|tb)\b/gi;

const UNIT_NORMALIZE = {
  percent: '%', day: 'days', hour: 'hours', minute: 'minutes',
  second: 'seconds', week: 'weeks', month: 'months', user: 'users',
  request: 'requests', dollar: 'usd',
};

/** Numbers tied to a unit, e.g. "30 days", "99.9%", "500 users".
 *  These are the values that silently contradict each other across an issue
 *  and its decision doc. Returns Map<unit, Set<number>>. */
export function extractNumbersWithUnits(text) {
  const byUnit = new Map();
  if (!text) return byUnit;
  for (const match of String(text).matchAll(UNIT_PATTERN)) {
    const value = Number(match[1]);
    let unit = match[2].toLowerCase();
    unit = UNIT_NORMALIZE[unit] || unit;
    if (!byUnit.has(unit)) byUnit.set(unit, new Set());
    byUnit.get(unit).add(value);
  }
  return byUnit;
}

/** ISO-ish dates (YYYY-MM-DD) mentioned in text, as a Set of strings. */
export function extractDates(text) {
  if (!text) return new Set();
  return new Set(String(text).match(/\b\d{4}-\d{2}-\d{2}\b/g) || []);
}

export function daysBetween(a, b) {
  const ms = Math.abs(new Date(a).getTime() - new Date(b).getTime());
  return Math.floor(ms / 86400000);
}
