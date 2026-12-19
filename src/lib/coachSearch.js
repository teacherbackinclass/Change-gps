export const REGULATE_KEYWORDS = ['overwhelmed', 'anxious', 'panic', 'angry', 'spinning', 'stressed', "can't focus", "can't think"];

export function matchesRegulate(query) {
  const q = query.toLowerCase().replace(/’/g, "'");
  return REGULATE_KEYWORDS.some((k) => q.includes(k));
}

export function roleAllowed(item, role) {
  const tags = item.role_tags ?? ['BOTH'];
  return tags.includes('BOTH') || tags.includes(role);
}

export function scoreItem(item, terms) {
  const hay = [item.title, item.summary, ...(item.citations ?? []).map((c) => c.title)].join(' ').toLowerCase();
  return terms.reduce((n, t) => n + (hay.includes(t) ? 1 : 0), 0);
}

export function searchCoach(items, query, role, limit = 6) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const pool = items.filter((i) => roleAllowed(i, role));
  if (!terms.length) return { results: pool.slice(0, limit), closest: [] };
  const scored = pool.map((item) => ({ item, score: scoreItem(item, terms) }));
  const results = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.item);
  // "Closest" when nothing matches: rank by partial (prefix ≥3 chars) overlap, then keep original order.
  let closest = [];
  if (!results.length) {
    const partial = (item) => {
      const hay = `${item.title} ${item.summary}`.toLowerCase();
      return terms.reduce((n, t) => n + (t.length >= 3 && hay.includes(t.slice(0, 3)) ? 1 : 0), 0);
    };
    closest = pool.map((item, i) => ({ item, p: partial(item), i })).sort((a, b) => b.p - a.p || a.i - b.i).slice(0, 3).map((s) => s.item);
  }
  return { results, closest };
}
