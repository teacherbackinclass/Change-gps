// Plan item helpers: one key convention, structured tool snapshots, and safe
// JSON import. Pure functions only, so they run under `node --test`.

export const SNAPSHOT_VERSION = 1;
export const PLAN_KEY_RE = /^(move|tool|map|sim):[A-Za-z0-9:_-]+$/;

export const toolKey = (slug) => `tool:${slug}`;

/**
 * Build a plan item for an interactive tool. `data` is the tool's structured
 * state, kept so the plan can render it richly and the tool can reopen it.
 */
export function toolPlanItem(topic, { title, why, steps, data }) {
  return {
    key: toolKey(topic.slug),
    source: `Tool · ${topic.title}`,
    title,
    why,
    steps,
    snapshot: { tool: topic.tool_component, slug: topic.slug, version: SNAPSHOT_VERSION, data },
  };
}

/** The saved snapshot data for a tool, or null if none or it belongs to another tool. */
export function snapshotFor(savedPlan, topic) {
  const snap = savedPlan?.[toolKey(topic.slug)]?.snapshot;
  if (!snap || snap.tool !== topic.tool_component || snap.version !== SNAPSHOT_VERSION) return null;
  return snap.data ?? null;
}

// Keys used before tool keys followed `tool:<slug>`.
export const LEGACY_KEYS = {
  'tool:focus-influence': 'tool:focus-influence-sort',
  'tool:next-step': 'tool:next-step-builder',
};

export function migrateSavedPlan(savedPlan = {}) {
  const out = {};
  for (const [k, item] of Object.entries(savedPlan)) {
    const key = LEGACY_KEYS[k] ?? k;
    if (out[key]) continue; // a current-format item wins over a legacy one
    out[key] = key === k ? item : { ...item, key };
  }
  return out;
}

const MAX_ITEMS = 100;
const MAX_STR = 2000;
const str = (v) => (typeof v === 'string' ? v.slice(0, MAX_STR) : null);

function cleanItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const key = LEGACY_KEYS[raw.key] ?? raw.key;
  if (typeof key !== 'string' || !PLAN_KEY_RE.test(key)) return null;
  const title = str(raw.title);
  if (!title) return null;
  const item = {
    key,
    source: str(raw.source) ?? 'Imported',
    title,
    why: str(raw.why) ?? '',
    steps: Array.isArray(raw.steps) ? raw.steps.map(str).filter(Boolean).slice(0, 50) : [],
  };
  if (typeof raw.saved_at === 'string' && !Number.isNaN(Date.parse(raw.saved_at))) item.saved_at = raw.saved_at;
  if (raw.done === true) {
    item.done = true;
    if (typeof raw.done_at === 'string' && !Number.isNaN(Date.parse(raw.done_at))) item.done_at = raw.done_at;
  }
  if (raw.snapshot && typeof raw.snapshot === 'object' && typeof raw.snapshot.tool === 'string' && raw.snapshot.data && typeof raw.snapshot.data === 'object') {
    item.snapshot = { tool: raw.snapshot.tool, slug: str(raw.snapshot.slug), version: raw.snapshot.version, data: raw.snapshot.data };
  }
  return item;
}

export function looksLikeDiagnosis(d) {
  return !!(d && typeof d === 'object'
    && d.coach?.where_you_likely_are && typeof d.coach.where_you_likely_are.adkar_barrier === 'string'
    && d.input_echo?.signals && typeof d.input_echo.signals.barrier_tag === 'string'
    && d._internal && typeof d._internal.final_route_hint === 'string');
}

/**
 * Parse an exported plan file. Returns { items, diagnosis, skipped, error }.
 * Never throws; bad items are skipped and counted.
 */
export function parsePlanImport(text) {
  let payload;
  try { payload = JSON.parse(text); } catch { return { items: [], diagnosis: null, skipped: 0, error: 'That file is not valid JSON.' }; }
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.items)) {
    return { items: [], diagnosis: null, skipped: 0, error: 'That file is not a Change GPS plan export.' };
  }
  const items = [];
  let skipped = 0;
  for (const raw of payload.items.slice(0, MAX_ITEMS)) {
    const item = cleanItem(raw);
    if (item) items.push(item); else skipped++;
  }
  skipped += Math.max(0, payload.items.length - MAX_ITEMS);
  return { items, diagnosis: looksLikeDiagnosis(payload.diagnosis) ? payload.diagnosis : null, reflection: str(payload.reflection) ?? '', skipped, error: null };
}
