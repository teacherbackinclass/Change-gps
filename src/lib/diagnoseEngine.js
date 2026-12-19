// Deterministic Change GPS scoring engine. No randomness, no AI.

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function mean(values) {
  const nums = values.filter(isNum);
  if (!nums.length) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

const ADKAR_DIMS = [
  ['AWARENESS', ['ADKAR_A1', 'ADKAR_A2']],
  ['DESIRE', ['ADKAR_D1', 'ADKAR_D2']],
  ['KNOWLEDGE', ['ADKAR_K1', 'ADKAR_K2']],
  ['ABILITY', ['ADKAR_AB1', 'ADKAR_AB2']],
  ['REINFORCEMENT', ['ADKAR_R1', 'ADKAR_R2']],
];

export function scoreADKAR(responses = {}) {
  const means = ADKAR_DIMS.map(([dim, ids]) => [dim, mean(ids.map((id) => responses[id]))]);
  let barrier = null;
  let lowest = Infinity;
  // Strict < keeps the earliest dimension on ties (A → D → K → AB → R).
  for (const [dim, m] of means) {
    if (m !== null && m < lowest) { lowest = m; barrier = dim; }
  }
  const scored = means.filter(([, m]) => m !== null);
  const allAbove = scored.length > 0 && scored.every(([, m]) => m > 2.0);
  const byDim = Object.fromEntries(means);
  return {
    adkar_barrier: !barrier || allAbove ? 'UNKNOWN' : barrier,
    barrier_tag: barrier || 'AWARENESS',
    ability_mean_0_4: byDim.ABILITY,
    reinforcement_mean_0_4: byDim.REINFORCEMENT,
  };
}

const LOAD_REVERSE = new Set(['L3', 'L5', 'L6']);
export function scoreChangeLoad(responses = {}) {
  const vals = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'].map((id) => {
    const raw = responses[id];
    if (!isNum(raw)) return null;
    return LOAD_REVERSE.has(id) ? 4 - raw : raw;
  });
  const m = mean(vals);
  let route_hint = 'NORMAL';
  if (m !== null && m >= 3.0) route_hint = 'REGULATE_FIRST';
  else if (m !== null && m >= 2.0) route_hint = 'MICRO_MOVE_ONLY';
  return { load_score_0_4: m, route_hint };
}

export function scoreGovernanceClarity(responses = {}) {
  const m = mean(['G1', 'G2', 'G3', 'G4', 'G5', 'G6'].map((id) => responses[id]));
  if (m === null) return { gov_clarity_mean_0_4: null, signals_clarity_0_5: null, gov_clarity_band: 'UNKNOWN' };
  const signals_clarity_0_5 = clamp(Math.round((m / 4) * 5), 0, 5);
  const gov_clarity_band = m <= 1.5 ? 'SEVERE_UNCERTAINTY' : m <= 2.5 ? 'SOME_UNCERTAINTY' : 'CLEAR_ENOUGH';
  return { gov_clarity_mean_0_4: m, signals_clarity_0_5, gov_clarity_band };
}

function topTwo(entries) {
  const sorted = [...entries].sort((a, b) => b[1] - a[1]); // stable: preserves priority order on ties
  return [sorted[0], sorted[1] ?? [null, 0]];
}

export function scoreZones(responses = {}, ability_mean = null, reinforcement_mean = null) {
  const entries = ['Z1', 'Z2', 'Z3', 'Z4'].filter((id) => isNum(responses[id])).map((id) => [id, responses[id]]);
  if (!entries.length) return { zones_of_change: 'UNKNOWN', zone_confidence_0_1: 0 };
  const [[topId, max], [, second]] = topTwo(entries);
  const confidence = (max - second) / 4;
  let zone;
  if (topId === 'Z1') zone = 'STATUS_QUO';
  else if (topId === 'Z2') zone = 'DISRUPTION';
  else if (topId === 'Z4') zone = 'INNOVATION';
  else zone = isNum(ability_mean) && isNum(reinforcement_mean) && ability_mean >= 2.5 && reinforcement_mean >= 2.0 ? 'ADOPTION' : 'ADAPTATION';
  return { zones_of_change: confidence < 0.15 ? 'UNKNOWN' : zone, zone_confidence_0_1: confidence };
}

export function scoreBridges(responses = {}) {
  // Order here is the tie-break priority: NEUTRAL_ZONE > ENDINGS > NEW_BEGINNING.
  const dims = [
    ['NEUTRAL_ZONE', mean([responses.NZ1, responses.NZ2])],
    ['ENDINGS', mean([responses.E1, responses.E2])],
    ['NEW_BEGINNING', mean([responses.NB1, responses.NB2])],
  ].filter(([, m]) => m !== null);
  if (!dims.length) return { bridges_phase: 'UNKNOWN', bridges_confidence_0_1: 0 };
  const [[phase, hi], [, second]] = topTwo(dims);
  const confidence = (hi - second) / 4;
  return { bridges_phase: confidence < 0.15 ? 'UNKNOWN' : phase, bridges_confidence_0_1: confidence };
}

const PERSONA_MAP = { 1: 'MOVER_EARLY_ADAPTER', 2: 'WAITER_PROOF_SEEKER', 3: 'CONTROLLER_RISK_SENTINEL', 4: 'WITHDRAWN_CHECKED_OUT' };
export function scorePersona(responses = {}) {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let any = false;
  for (let i = 1; i <= 8; i++) {
    const v = responses[`P${i}`];
    if (counts[v] !== undefined) { counts[v]++; any = true; }
  }
  if (!any) return { persona_label: null };
  let best = null;
  for (const v of [2, 3, 1, 4]) if (best === null || counts[v] > counts[best]) best = v;
  return { persona_label: PERSONA_MAP[best] };
}

export function scorePOD(responses = {}, load_score_0_4 = null) {
  const m = mean(['P1', 'P2', 'P3'].map((id) => responses[id]));
  const override = m !== null && isNum(load_score_0_4) && m < 2.0 && load_score_0_4 >= 2.5 ? 'REGULATE_FIRST' : null;
  return { pod_mean_0_4: m, pod_route_override: override };
}

export function computeConfidence(ability_mean_0_4, pod_mean_0_4) {
  const a = isNum(ability_mean_0_4) ? ability_mean_0_4 : 2.0;
  const p = isNum(pod_mean_0_4) ? pod_mean_0_4 : 2.0;
  return clamp(Math.round(((0.7 * a + 0.3 * p) / 4) * 5), 0, 5);
}

function confidenceNote(mode, zone, bridges) {
  if (mode === 'QUICK') return 'Quick Check gives a rough read. Run the Full Read for a more confident picture.';
  if (zone === 'UNKNOWN' || bridges === 'UNKNOWN') return 'Some signals are mixed. Treat this as a starting hypothesis and check it against your experience.';
  return 'Your answers point in a fairly consistent direction.';
}

export function scoreDiagnose(moduleResponses = {}, role = 'PEOPLE_LEADER', mode = 'FULL', extras = {}) {
  const adkar = scoreADKAR(moduleResponses.ADKAR_BARRIER);
  const load = scoreChangeLoad(moduleResponses.CHANGE_LOAD);
  const gov = scoreGovernanceClarity(moduleResponses.GOVERNANCE_CLARITY);
  const zones = scoreZones(moduleResponses.ZONES_OF_CHANGE, adkar.ability_mean_0_4, adkar.reinforcement_mean_0_4);
  const bridges = scoreBridges(moduleResponses.BRIDGES_PHASE);
  const persona = scorePersona(moduleResponses.PERSONA_CLASSIFIER);
  const pod = scorePOD(moduleResponses.POINT_OF_DECISION, load.load_score_0_4);
  const confidence = computeConfidence(adkar.ability_mean_0_4, pod.pod_mean_0_4);
  const final_route_hint = pod.pod_route_override || load.route_hint || 'NORMAL';

  return {
    input_echo: {
      role,
      signals: {
        clarity: gov.signals_clarity_0_5 ?? 0,
        confidence,
        barrier_tag: adkar.barrier_tag,
        action_completed: false,
      },
    },
    coach: {
      where_you_likely_are: {
        adkar_barrier: adkar.adkar_barrier,
        bridges_phase: bridges.bridges_phase,
        zones_of_change: zones.zones_of_change,
        confidence_note: confidenceNote(mode, zones.zones_of_change, bridges.bridges_phase),
      },
    },
    _internal: {
      ability_mean_0_4: adkar.ability_mean_0_4,
      reinforcement_mean_0_4: adkar.reinforcement_mean_0_4,
      load_score_0_4: load.load_score_0_4,
      route_hint: load.route_hint,
      gov_clarity_mean_0_4: gov.gov_clarity_mean_0_4,
      gov_clarity_band: gov.gov_clarity_band,
      zone_confidence_0_1: zones.zone_confidence_0_1,
      bridges_confidence_0_1: bridges.bridges_confidence_0_1,
      pod_mean_0_4: pod.pod_mean_0_4,
      pod_route_override: pod.pod_route_override,
      persona_label: persona.persona_label,
      valence: extras.valence ?? null,
      final_route_hint,
      mode,
    },
  };
}

// Quick Check: map 3 forced-choice answers to a minimal moduleResponses packet.
const QUICK_LOAD = {
  POSITIVE: { L1: 1, L2: 1, L3: 3, L4: 1, L5: 3, L6: 3 },     // mean 1.0 → NORMAL
  NEUTRAL: { L1: 1, L2: 2, L3: 3, L4: 1, L5: 2, L6: 3 },      // mean ~1.33 → NORMAL
  NEGATIVE: { L1: 2, L2: 2, L3: 2, L4: 3, L5: 2, L6: 2 },     // mean ~2.17 → MICRO_MOVE_ONLY
  OVERWHELMED: { L1: 4, L2: 4, L3: 0, L4: 4, L5: 1, L6: 0 },  // mean ~3.83 → REGULATE_FIRST
};
const QUICK_ZONE = { ENDINGS: 'Z2', NEUTRAL_ZONE: 'Z3', NEW_BEGINNING: 'Z3' };

export function quickToModuleResponses({ valence, barrier, bridge }) {
  const adkar = {};
  for (const [dim, ids] of ADKAR_DIMS) for (const id of ids) adkar[id] = dim === barrier ? 1 : 3;
  const bridges = { E1: 1, E2: 1, NZ1: 1, NZ2: 1, NB1: 1, NB2: 1 };
  const prefix = { ENDINGS: 'E', NEUTRAL_ZONE: 'NZ', NEW_BEGINNING: 'NB' }[bridge];
  if (prefix) { bridges[`${prefix}1`] = 4; bridges[`${prefix}2`] = 4; }
  const zones = { Z1: 1, Z2: 1, Z3: 1, Z4: 1 };
  if (QUICK_ZONE[bridge]) zones[QUICK_ZONE[bridge]] = 4;
  return {
    ADKAR_BARRIER: adkar,
    CHANGE_LOAD: QUICK_LOAD[valence] ?? {},
    BRIDGES_PHASE: bridges,
    ZONES_OF_CHANGE: zones,
  };
}

export function scoreQuick(answers, role) {
  return scoreDiagnose(quickToModuleResponses(answers), role, 'QUICK', { valence: answers.valence });
}

// What this engine reads from the diagnose config. The build-time contract
// check (scripts/check-config.mjs) compares it with
// public/configs/01_diagnose_module_config.json so the two cannot drift.
export const ENGINE_CONTRACT = {
  modules: {
    ADKAR_BARRIER: ADKAR_DIMS.flatMap(([, ids]) => ids),
    CHANGE_LOAD: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'],
    GOVERNANCE_CLARITY: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6'],
    ZONES_OF_CHANGE: ['Z1', 'Z2', 'Z3', 'Z4'],
    BRIDGES_PHASE: ['E1', 'E2', 'NZ1', 'NZ2', 'NB1', 'NB2'],
    PERSONA_CLASSIFIER: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8'],
    POINT_OF_DECISION: ['P1', 'P2', 'P3'],
  },
  reverse_scored: { CHANGE_LOAD: [...LOAD_REVERSE] },
  persona_values: Object.keys(PERSONA_MAP).map(Number),
  adkar_tags: ADKAR_DIMS.map(([dim]) => dim),
  quick_check: {
    QC_VALENCE: Object.keys(QUICK_LOAD),
    QC_BARRIER: ADKAR_DIMS.map(([dim]) => dim),
    QC_BRIDGE: ['ENDINGS', 'NEUTRAL_ZONE', 'NEW_BEGINNING'],
  },
};
