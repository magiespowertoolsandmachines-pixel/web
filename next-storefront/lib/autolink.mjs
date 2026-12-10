// Automatic contextual internal links for article bodies and product descriptions.
// Rules follow Google's link guidance and common safe practice:
// - link words that are already in the sentence (never insert keywords), descriptive and short;
// - first match only, and each target page at most once per page;
// - at most one automatic link per paragraph or list item, so links are spaced out with context;
// - a word-count cap (about one link per 150 words) plus a hard cap per page type;
// - never link a page to itself, never inside headings, existing links or code;
// - only link to indexable pages that have products, with no ambiguous single words.

const AMBIGUOUS_BRANDS = new Set(['total', 'premier', 'generic', 'defu', 'lion', 'royal']);
const SKIP_CATEGORIES = new Set(['generic', 'total', 'uncategorized']);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function variants(name) {
  const n = name.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ').trim();
  const out = new Set([n]);
  if (/s$/.test(n) && !/ss$/.test(n)) out.add(n.replace(/s$/, '')); else out.add(n + 's');
  // A single word is only safe in its plural form ("grinders", not "drill" or "level").
  return [...out].filter(v => v.includes(' ') ? v.length >= 6 : v.length >= 7 && /s$/.test(v));
}

/** Build link targets from the catalogue. Categories (hubs) come first, then brands, then tools. */
export function linkTargets({ categories = [], brands = [] } = {}) {
  const targets = [];
  for (const c of categories) {
    if (!c?.slug || SKIP_CATEGORIES.has(c.slug)) continue;
    const phrases = variants(c.name);
    if (phrases.length) targets.push({ href: '/product-category/' + c.slug + '/', phrases, kind: 'category' });
  }
  for (const b of brands) {
    if (!b?.slug || !b.name || AMBIGUOUS_BRANDS.has(b.name.toLowerCase()) || b.name.length < 3) continue;
    targets.push({ href: '/brands/' + b.slug + '/', phrases: [b.name + ' products', b.name + ' tools', b.name], kind: 'brand', caseSensitive: true });
  }
  targets.push({ href: '/electricity-consumption-calculator/', phrases: ['electricity consumption calculator', 'power consumption calculator', 'kenya power bill'], kind: 'tool' });
  return targets;
}

const MASK = /\[[^\]]*\]\([^)]*\)|`[^`]*`|\*\*|__|<\/?u>|https?:\/\/\S+/g;

function linkText(text, target, avoid = []) {
  let masked = text.replace(MASK, m => '\u0000'.repeat(m.length));
  for (const a of avoid) if (a) masked = masked.replace(new RegExp(esc(a), 'gi'), m => '\u0000'.repeat(m.length));
  let best = null;
  for (const phrase of [...target.phrases].sort((a, b) => b.length - a.length)) {
    const re = new RegExp('(^|[^\\p{L}\\p{N}-])(' + esc(phrase) + ')(?=$|[^\\p{L}\\p{N}-])', target.caseSensitive ? 'u' : 'iu');
    const m = re.exec(masked);
    if (m && (!best || m.index + m[1].length < best.index)) best = { index: m.index + m[1].length, length: m[2].length };
  }
  if (!best) return null;
  const anchor = text.slice(best.index, best.index + best.length);
  return text.slice(0, best.index) + '[' + anchor + '](' + target.href + ')' + text.slice(best.index + best.length);
}

/**
 * Add automatic links to rich-text blocks (from richBlocks). Returns new blocks.
 * options: max (hard cap), exclude (hrefs never linked: the page itself, its own category, etc.),
 * avoid (text never used as an anchor, such as the page's own product name).
 */
export function autoLink(blocks, targets, { max = 6, exclude = [], avoid = [] } = {}) {
  if (!Array.isArray(blocks) || !targets?.length) return blocks;
  const textOf = b => b.text ?? [...(b.items || []), ...(b.rows || []).flat()].join('\n');
  const words = blocks.reduce((n, b) => n + String(textOf(b)).split(/\s+/).filter(Boolean).length, 0);
  let budget = Math.min(max, Math.max(1, Math.floor(words / 150) + 1));
  const skip = new Set(exclude.map(h => String(h).replace(/\/?$/, '/')));
  // A target already linked by hand in the body counts as used.
  const body = blocks.map(textOf).join('\n');
  for (const t of targets) if (body.includes('](' + t.href + ')') || body.includes('](' + t.href.replace(/\/$/, '') + ')')) skip.add(t.href);
  const pool = targets.filter(t => !skip.has(t.href));
  const linkOne = text => {
    if (budget <= 0 || !text || /\]\(\//.test(text)) return text; // one link per paragraph or item
    for (const t of pool) {
      if (skip.has(t.href)) continue;
      const out = linkText(text, t, avoid);
      if (out) { skip.add(t.href); budget--; return out }
    }
    return text;
  };
  return blocks.map(b => {
    if (budget <= 0) return b;
    if (b.kind === 'p') return { ...b, text: linkOne(b.text) };
    if (b.kind === 'ul' || b.kind === 'ol') return { ...b, items: b.items.map(linkOne) };
    // Table body cells can carry a link (one per cell); header cells are labels and stay plain.
    if (b.kind === 'table') return { ...b, rows: b.rows.map(r => r.map(linkOne)) };
    return b;
  });
}
