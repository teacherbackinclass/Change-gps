// File-based team view. Each person exports a small summary of their results
// (no answers to individual questions); a leader loads several files and sees
// the group picture. Nothing is uploaded or stored. Pure functions, so they
// run under `node --test`.
import { readinessBand } from '../data/personas.js';

export const SUMMARY_FORMAT = 'change-gps-team-summary';
export const SUMMARY_VERSION = 1;
export const MIN_GROUP = 3; // below this, results may identify individuals

const BARRIERS = ['AWARENESS', 'DESIRE', 'KNOWLEDGE', 'ABILITY', 'REINFORCEMENT'];
const ZONES = ['STATUS_QUO', 'DISRUPTION', 'ADAPTATION', 'ADOPTION', 'INNOVATION', 'UNKNOWN'];
const BRIDGES = ['ENDINGS', 'NEUTRAL_ZONE', 'NEW_BEGINNING', 'UNKNOWN'];
const ROUTES = ['REGULATE_FIRST', 'MICRO_MOVE_ONLY', 'NORMAL'];
const PERSONAS = ['MOVER_EARLY_ADAPTER', 'WAITER_PROOF_SEEKER', 'CONTROLLER_RISK_SENTINEL', 'WITHDRAWN_CHECKED_OUT'];
const READINESS = ['LOW', 'SOME', 'READY'];

const randomId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
const pick = (v, allowed) => (allowed.includes(v) ? v : null);
const num05 = (v) => (typeof v === 'number' && v >= 0 && v <= 5 ? v : null);

/** Build the shareable summary from a diagnosis. `name` is optional. */
export function buildTeamSummary(diagnosis, { name = '', planProgress = null, now = new Date(), id = randomId() } = {}) {
  const w = diagnosis.coach.where_you_likely_are;
  const i = diagnosis._internal;
  return {
    format: SUMMARY_FORMAT,
    format_version: SUMMARY_VERSION,
    id,
    name: String(name).trim().slice(0, 60),
    created_at: now.toISOString(),
    diagnosed_at: diagnosis.saved_at ?? null,
    mode: i.mode === 'QUICK' ? 'QUICK' : 'FULL',
    role: diagnosis.input_echo.role,
    barrier: diagnosis.input_echo.signals.barrier_tag,
    single_barrier: w.adkar_barrier !== 'UNKNOWN',
    zone: w.zones_of_change,
    bridges_phase: w.bridges_phase,
    route: i.final_route_hint,
    clarity_0_5: i.mode === 'QUICK' ? null : diagnosis.input_echo.signals.clarity,
    confidence_0_5: diagnosis.input_echo.signals.confidence,
    persona: i.persona_label ?? null,
    readiness: readinessBand(i.pod_mean_0_4),
    plan_progress: planProgress && planProgress.total ? { done: planProgress.done, total: planProgress.total } : null,
  };
}

/** Validate one file's text. Returns { summary } or { error }. Never throws. */
export function parseTeamSummary(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return { error: 'not valid JSON' }; }
  if (!raw || raw.format !== SUMMARY_FORMAT) return { error: 'not a Change GPS team summary' };
  if (raw.format_version !== SUMMARY_VERSION) return { error: 'made by a different version of Change GPS' };
  const barrier = pick(raw.barrier, BARRIERS);
  if (!barrier || typeof raw.id !== 'string' || !raw.id) return { error: 'missing its results' };
  const pp = raw.plan_progress;
  return {
    summary: {
      id: raw.id.slice(0, 80),
      name: typeof raw.name === 'string' ? raw.name.trim().slice(0, 60) : '',
      created_at: typeof raw.created_at === 'string' && !Number.isNaN(Date.parse(raw.created_at)) ? raw.created_at : null,
      mode: raw.mode === 'QUICK' ? 'QUICK' : 'FULL',
      barrier,
      single_barrier: raw.single_barrier !== false,
      zone: pick(raw.zone, ZONES) ?? 'UNKNOWN',
      bridges_phase: pick(raw.bridges_phase, BRIDGES) ?? 'UNKNOWN',
      route: pick(raw.route, ROUTES) ?? 'NORMAL',
      clarity_0_5: num05(raw.clarity_0_5),
      confidence_0_5: num05(raw.confidence_0_5),
      persona: pick(raw.persona, PERSONAS),
      readiness: pick(raw.readiness, READINESS),
      plan_progress: pp && Number.isInteger(pp.done) && Number.isInteger(pp.total) && pp.total > 0 && pp.done >= 0 && pp.done <= pp.total ? { done: pp.done, total: pp.total } : null,
    },
  };
}

/**
 * Add parsed summaries to a list, replacing an older file from the same
 * person (same id) with the newer one. Returns { list, added, replaced, unchanged }.
 */
export function mergeSummaries(list, incoming) {
  const byId = new Map(list.map((s) => [s.id, s]));
  let added = 0; let replaced = 0; let unchanged = 0;
  for (const s of incoming) {
    const prev = byId.get(s.id);
    if (!prev) { byId.set(s.id, s); added++; continue; }
    if ((s.created_at ?? '') > (prev.created_at ?? '')) { byId.set(s.id, s); replaced++; } else unchanged++;
  }
  return { list: [...byId.values()], added, replaced, unchanged };
}

const count = (list, key, keys) => {
  const out = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const s of list) if (s[key] != null && s[key] in out) out[s[key]]++;
  return out;
};
const mean = (vals) => {
  const v = vals.filter((x) => typeof x === 'number');
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
};
// Most common key; ties go to the earlier key in `keys`.
const top = (counts, keys) => keys.reduce((best, k) => (counts[k] > (counts[best] ?? 0) ? k : best), null);

/** Combine summaries into the team picture. */
export function aggregateTeam(list) {
  const n = list.length;
  const barriers = count(list, 'barrier', BARRIERS);
  const zones = count(list, 'zone', ZONES);
  const bridges = count(list, 'bridges_phase', BRIDGES);
  const routes = count(list, 'route', ROUTES);
  const personas = count(list, 'persona', PERSONAS);
  const readiness = count(list, 'readiness', READINESS);
  const withPlan = list.filter((s) => s.plan_progress);
  const topBarrier = top(barriers, BARRIERS);
  const overloaded = routes.REGULATE_FIRST;
  const stretched = routes.MICRO_MOVE_ONLY;

  let focus = null;
  if (n) {
    if (overloaded / n >= 1 / 3) focus = { kind: 'LOAD', barrier: topBarrier };
    else focus = { kind: 'BARRIER', barrier: topBarrier, share: barriers[topBarrier] / n };
  }

  return {
    n,
    small_group: n > 0 && n < MIN_GROUP,
    barriers, zones, bridges, routes, personas, readiness,
    persona_n: list.filter((s) => s.persona).length,
    readiness_n: list.filter((s) => s.readiness).length,
    top_barrier: topBarrier,
    overloaded, stretched,
    clarity_mean: mean(list.map((s) => s.clarity_0_5)),
    confidence_mean: mean(list.map((s) => s.confidence_0_5)),
    plan: withPlan.length ? { people: withPlan.length, done: withPlan.reduce((a, s) => a + s.plan_progress.done, 0), total: withPlan.reduce((a, s) => a + s.plan_progress.total, 0) } : null,
    quick_count: list.filter((s) => s.mode === 'QUICK').length,
    focus,
  };
}
