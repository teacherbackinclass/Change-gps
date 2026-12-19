export const REGULATE_KEYWORDS = ['overwhelmed', 'anxious', 'panic', 'angry', 'spinning', 'stressed', "can't focus", "can't think"];

const norm = (s) => String(s ?? '').toLowerCase().replace(/[’‘]/g, "'");

export function matchesRegulate(query) {
  const q = norm(query);
  return REGULATE_KEYWORDS.some((k) => q.includes(k));
}

export function roleAllowed(item, role) {
  const tags = item.role_tags ?? ['BOTH'];
  return tags.includes('BOTH') || tags.includes(role);
}

// Words that carry no meaning on their own, so "how do I deal with pushback"
// is searched as "deal pushback".
const STOP = new Set(('a an and are as at be but by can do does for from get got had has have how i i\'m im in is it its '
  + 'me my of on or our so that the their them they this to us was we what when where which who why will with you your '
  + 'am about any been being should would could just really very want need help feel feeling change changes team out up all more some not no like now then there here also if into over one').split(' '));

/** Crude suffix stripping so "resisting", "resists" and "resistance" meet at "resist". */
export function stem(word) {
  let w = word;
  for (const suf of ['ances', 'ance', 'ences', 'ence', 'ings', 'ing', 'ers', 'er', 'ed', 'es', 'ly', 's']) {
    if (w.length - suf.length >= 4 && w.endsWith(suf)) { w = w.slice(0, -suf.length); break; }
  }
  return w;
}

export function queryTerms(query) {
  return norm(query).split(/[^a-z0-9'-]+/).map((t) => t.replace(/^['-]+|['-]+$/g, '')).filter((t) => t && !STOP.has(t)).map(stem);
}

const words = (text) => new Set(norm(text).split(/[^a-z0-9'-]+/).filter(Boolean).map(stem));

// Field weights: a hit in the title or keywords says more than one in body text.
function fields(item) {
  return [
    [3, `${item.title} ${(item.keywords ?? []).join(' ')}`],
    [1, [item.summary, ...(item.citations ?? []).map((c) => c.title),
      ...Object.values(item.role_specific_framing ?? {}), ...Object.values(item.bridge_messages ?? {})].join(' ')],
  ].map(([w, text]) => [w, words(text)]);
}

export function scoreItem(item, terms, query = '') {
  const f = fields(item);
  let score = 0;
  for (const t of terms) score += Math.max(0, ...f.map(([w, set]) => (set.has(t) ? w : 0)));
  // Multi-word keywords ("too much", "push back") count when the query contains the phrase.
  const q = norm(query);
  for (const k of item.keywords ?? []) if (k.includes(' ') && q.includes(norm(k))) score += 3;
  return score;
}

export function searchCoach(items, query, role, limit = 6) {
  const terms = queryTerms(query);
  const pool = items.filter((i) => roleAllowed(i, role));
  if (!norm(query).trim()) return { results: pool.slice(0, limit), closest: [], otherRole: [] };
  const scored = pool.map((item, i) => ({ item, i, score: scoreItem(item, terms, query) }));
  const results = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, limit).map((s) => s.item);
  // "Closest" when nothing matches: rank by partial (prefix ≥3 chars) overlap, then keep original order.
  let closest = [];
  if (!results.length) {
    const partial = (item) => {
      const hay = norm(`${item.title} ${item.summary} ${(item.keywords ?? []).join(' ')}`);
      return terms.reduce((n, t) => n + (t.length >= 3 && hay.includes(t.slice(0, 3)) ? 1 : 0), 0);
    };
    closest = pool.map((item, i) => ({ item, p: partial(item), i })).sort((a, b) => b.p - a.p || a.i - b.i).slice(0, 3).map((s) => s.item);
  }
  // Matches written for the other role: offer them, labelled, rather than a
  // dead end.
  // Also offered when they match better than anything written for this role.
  const best = results.length ? scoreItem(results[0], terms, query) : 0;
  const otherRole = items.filter((i) => !roleAllowed(i, role)).map((item, i) => ({ item, i, score: scoreItem(item, terms, query) }))
    .filter((s) => s.score > best).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, 3).map((s) => s.item);
  return { results, closest, otherRole };
}
