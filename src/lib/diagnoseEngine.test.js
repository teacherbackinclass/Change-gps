import { describe, expect, it } from 'vitest';
import {
  computeConfidence,
  scoreADKAR,
  scoreBridges,
  scoreChangeLoad,
  scoreDiagnose,
  scoreGovernanceClarity,
  scorePOD,
  scorePersona,
  scoreZones,
} from './diagnoseEngine';
import { positionFromZone, stageFromPosition } from './changeCurve';
import { loadConfig } from '../config/loadConfig';

const all = (ids, v) => Object.fromEntries(ids.map(id => [id, v]));
const ADKAR_IDS = ['ADKAR_A1', 'ADKAR_A2', 'ADKAR_D1', 'ADKAR_D2', 'ADKAR_K1', 'ADKAR_K2', 'ADKAR_AB1', 'ADKAR_AB2', 'ADKAR_R1', 'ADKAR_R2'];

describe('scoreADKAR', () => {
  it('picks the lowest dimension as the barrier', () => {
    const r = scoreADKAR({ ...all(ADKAR_IDS, 3), ADKAR_K1: 1, ADKAR_K2: 0 });
    expect(r.adkar_barrier).toBe('KNOWLEDGE');
    expect(r.barrier_tag).toBe('KNOWLEDGE');
  });

  it('breaks ties in ADKAR order', () => {
    const r = scoreADKAR({ ...all(ADKAR_IDS, 3), ADKAR_D1: 1, ADKAR_D2: 1, ADKAR_AB1: 1, ADKAR_AB2: 1 });
    expect(r.barrier_tag).toBe('DESIRE');
  });

  it('reports UNKNOWN when every dimension is above 2 but still tags the lowest', () => {
    const r = scoreADKAR({ ...all(ADKAR_IDS, 4), ADKAR_R1: 3 });
    expect(r.adkar_barrier).toBe('UNKNOWN');
    expect(r.barrier_tag).toBe('REINFORCEMENT');
  });
});

describe('scoreChangeLoad', () => {
  const ids = ['LOAD_L1', 'LOAD_L2', 'LOAD_L3', 'LOAD_L4', 'LOAD_L5', 'LOAD_L6'];

  it('reverse-scores L3, L5, L6', () => {
    // High load answers: agree with burden items, disagree with capacity items.
    const r = scoreChangeLoad({ LOAD_L1: 4, LOAD_L2: 4, LOAD_L3: 0, LOAD_L4: 4, LOAD_L5: 0, LOAD_L6: 0 });
    expect(r.load_score_0_4).toBe(4);
    expect(r.route_hint).toBe('REGULATE_FIRST');
  });

  it('returns MICRO_MOVE_ONLY between 2 and 3', () => {
    expect(scoreChangeLoad(all(ids, 2)).route_hint).toBe('MICRO_MOVE_ONLY');
  });

  it('returns NORMAL for low load and for no answers', () => {
    expect(scoreChangeLoad({ LOAD_L1: 0, LOAD_L3: 4 }).route_hint).toBe('NORMAL');
    expect(scoreChangeLoad({}).route_hint).toBe('NORMAL');
  });
});

describe('scoreGovernanceClarity', () => {
  const ids = ['GOV_G1', 'GOV_G2', 'GOV_G3', 'GOV_G4', 'GOV_G5', 'GOV_G6'];
  it.each([
    [0, 0, 'SEVERE_UNCERTAINTY'],
    [2, 3, 'SOME_UNCERTAINTY'],
    [4, 5, 'CLEAR_ENOUGH'],
  ])('mean %d → clarity %d, %s', (v, clarity, band) => {
    const r = scoreGovernanceClarity(all(ids, v));
    expect(r.signals_clarity_0_5).toBe(clarity);
    expect(r.gov_clarity_band).toBe(band);
  });
});

describe('scoreZones', () => {
  it('maps the strongest item to its zone', () => {
    expect(scoreZones({ ZONE_Z1: 0, ZONE_Z2: 4, ZONE_Z3: 1, ZONE_Z4: 0 }).zones_of_change).toBe('DISRUPTION');
  });

  it('splits Z3 into ADOPTION or ADAPTATION using ability and reinforcement', () => {
    const z3 = { ZONE_Z1: 0, ZONE_Z2: 0, ZONE_Z3: 4, ZONE_Z4: 1 };
    expect(scoreZones(z3, 3, 2.5).zones_of_change).toBe('ADOPTION');
    expect(scoreZones(z3, 2, 2.5).zones_of_change).toBe('ADAPTATION');
    expect(scoreZones(z3, 3, 1).zones_of_change).toBe('ADAPTATION');
  });

  it('returns UNKNOWN when the top two are close', () => {
    expect(scoreZones({ ZONE_Z1: 3, ZONE_Z2: 3, ZONE_Z3: 0, ZONE_Z4: 0 }).zones_of_change).toBe('UNKNOWN');
  });
});

describe('scoreBridges', () => {
  it('picks the strongest phase', () => {
    const r = scoreBridges({ BRIDGES_E1: 4, BRIDGES_E2: 4, BRIDGES_NZ1: 1, BRIDGES_NZ2: 1, BRIDGES_NB1: 0, BRIDGES_NB2: 0 });
    expect(r.bridges_phase).toBe('ENDINGS');
  });

  it('returns UNKNOWN on a tie', () => {
    const r = scoreBridges({ BRIDGES_E1: 3, BRIDGES_E2: 3, BRIDGES_NZ1: 3, BRIDGES_NZ2: 3 });
    expect(r.bridges_phase).toBe('UNKNOWN');
  });
});

describe('scorePersona', () => {
  it('uses the most common answer, tie-breaking 2 > 3 > 1 > 4', () => {
    expect(scorePersona({ PERS_P1: 1, PERS_P2: 1, PERS_P3: 4 }).persona_label).toBe('MOVER_EARLY_ADAPTER');
    expect(scorePersona({ PERS_P1: 1, PERS_P2: 2 }).persona_label).toBe('WAITER_PROOF_SEEKER');
    expect(scorePersona({}).persona_label).toBeNull();
  });
});

describe('scorePOD', () => {
  it('overrides to REGULATE_FIRST only when readiness is low and load is high', () => {
    const low = { POD_P1: 1, POD_P2: 1, POD_P3: 1 };
    expect(scorePOD(low, 3).pod_route_override).toBe('REGULATE_FIRST');
    expect(scorePOD(low, 1).pod_route_override).toBeNull();
    expect(scorePOD({}, 4).pod_route_override).toBeNull();
  });
});

describe('computeConfidence', () => {
  it('weights ability 70% and readiness 30%, clamped to 0–5', () => {
    expect(computeConfidence(4, 4)).toBe(5);
    expect(computeConfidence(0, 0)).toBe(0);
    expect(computeConfidence(null, null)).toBe(3); // defaults to 2.0 each → 2.5 → rounds to 3
  });
});

describe('scoreDiagnose', () => {
  it('assembles the full result and lets POD override the load route', () => {
    const r = scoreDiagnose({
      ADKAR_BARRIER: { ...all(ADKAR_IDS, 3), ADKAR_A1: 0, ADKAR_A2: 0 },
      CHANGE_LOAD: { LOAD_L1: 3, LOAD_L2: 3, LOAD_L3: 1, LOAD_L4: 2, LOAD_L5: 2, LOAD_L6: 2 },
      POINT_OF_DECISION: { POD_P1: 0, POD_P2: 1, POD_P3: 1 },
    }, 'INDIVIDUAL');

    expect(r.input_echo.role).toBe('INDIVIDUAL');
    expect(r.input_echo.signals.barrier_tag).toBe('AWARENESS');
    expect(r._internal.route_hint).toBe('MICRO_MOVE_ONLY');
    expect(r._internal.final_route_hint).toBe('REGULATE_FIRST');
  });

  it('handles the quick-check packet (one answer per lens)', () => {
    const r = scoreDiagnose({
      ADKAR_BARRIER: { ADKAR_AB1: 1 },
      BRIDGES_PHASE: { BRIDGES_NZ1: 3 },
    }, 'PEOPLE_LEADER', 'QUICK');
    expect(r.coach.where_you_likely_are.adkar_barrier).toBe('ABILITY');
    expect(r.coach.where_you_likely_are.bridges_phase).toBe('NEUTRAL_ZONE');
    expect(r._internal.final_route_hint).toBe('NORMAL');
  });
});

describe('change curve', () => {
  it('places every zone inside its own stage', () => {
    for (const zone of ['STATUS_QUO', 'DISRUPTION', 'ADAPTATION', 'ADOPTION', 'INNOVATION']) {
      expect(stageFromPosition(positionFromZone(zone)).id).toBe(zone);
    }
  });
});

describe('bundled content', () => {
  it('loads and validates', () => {
    const cfg = loadConfig();
    expect(cfg.ui.global_layout.navigation.items.length).toBeGreaterThan(0);
  });

  it('gives every coach item a unique slug, a URL and at least one citation', () => {
    const items = loadConfig().content.coachLibrary.items;
    const slugs = new Set();
    for (const it of items) {
      expect(it.slug, it.id).toBeTruthy();
      expect(slugs.has(it.slug), `duplicate slug ${it.slug}`).toBe(false);
      slugs.add(it.slug);
      expect(it.url, it.id).toMatch(/^https:\/\//);
      expect(it.citations?.length, it.id).toBeGreaterThan(0);
    }
  });
});
