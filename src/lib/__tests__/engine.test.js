import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../diagnoseEngine.js';
import * as C from '../changeCurve.js';
import * as P from '../planUtils.js';

const adkar = (a, d, k, ab, r) => ({ ADKAR_A1: a, ADKAR_A2: a, ADKAR_D1: d, ADKAR_D2: d, ADKAR_K1: k, ADKAR_K2: k, ADKAR_AB1: ab, ADKAR_AB2: ab, ADKAR_R1: r, ADKAR_R2: r });

test('ADKAR lowest dimension is barrier', () => {
  const r = E.scoreADKAR(adkar(3, 3, 1, 3, 3));
  assert.equal(r.barrier_tag, 'KNOWLEDGE');
  assert.equal(r.adkar_barrier, 'KNOWLEDGE');
});
test('ADKAR tie-break follows A→D→K→AB→R', () => {
  assert.equal(E.scoreADKAR(adkar(3, 1, 1, 3, 1)).barrier_tag, 'DESIRE');
});
test('ADKAR all >2 → UNKNOWN but barrier_tag kept', () => {
  const r = E.scoreADKAR(adkar(4, 3, 4, 2.5, 4));
  assert.equal(r.adkar_barrier, 'UNKNOWN');
  assert.equal(r.barrier_tag, 'ABILITY');
});
test('ADKAR exactly 2.0 is not >2 → named barrier', () => {
  assert.equal(E.scoreADKAR(adkar(2, 3, 3, 3, 3)).adkar_barrier, 'AWARENESS');
});
test('ADKAR returns ability/reinforcement means', () => {
  const r = E.scoreADKAR(adkar(1, 1, 1, 3, 2));
  assert.equal(r.ability_mean_0_4, 3);
  assert.equal(r.reinforcement_mean_0_4, 2);
});

test('Change load reverse-scores L3/L5/L6', () => {
  const r = E.scoreChangeLoad({ L1: 4, L2: 4, L3: 0, L4: 4, L5: 0, L6: 0 });
  assert.equal(r.load_score_0_4, 4);
  assert.equal(r.route_hint, 'REGULATE_FIRST');
});
test('Change load thresholds', () => {
  assert.equal(E.scoreChangeLoad({ L1: 2, L2: 2, L4: 2 }).route_hint, 'MICRO_MOVE_ONLY');
  assert.equal(E.scoreChangeLoad({ L1: 1, L2: 1, L4: 1 }).route_hint, 'NORMAL');
  assert.equal(E.scoreChangeLoad({ L1: 3 }).route_hint, 'REGULATE_FIRST');
});

test('Governance clarity bands and signal', () => {
  const g = (v) => E.scoreGovernanceClarity({ G1: v, G2: v, G3: v, G4: v, G5: v, G6: v });
  assert.equal(g(1.5).gov_clarity_band, 'SEVERE_UNCERTAINTY');
  assert.equal(g(2.5).gov_clarity_band, 'SOME_UNCERTAINTY');
  assert.equal(g(3).gov_clarity_band, 'CLEAR_ENOUGH');
  assert.equal(g(4).signals_clarity_0_5, 5);
  assert.equal(g(2).signals_clarity_0_5, 3);
  assert.equal(g(0).signals_clarity_0_5, 0);
});

test('Zones: highest wins and Z3 splits on ability/reinforcement', () => {
  assert.equal(E.scoreZones({ Z1: 0, Z2: 4, Z3: 1, Z4: 0 }).zones_of_change, 'DISRUPTION');
  assert.equal(E.scoreZones({ Z1: 0, Z2: 1, Z3: 4, Z4: 0 }, 3, 2).zones_of_change, 'ADOPTION');
  assert.equal(E.scoreZones({ Z1: 0, Z2: 1, Z3: 4, Z4: 0 }, 2, 2).zones_of_change, 'ADAPTATION');
  assert.equal(E.scoreZones({ Z1: 0, Z2: 1, Z3: 4, Z4: 0 }, 3, 1.5).zones_of_change, 'ADAPTATION');
  assert.equal(E.scoreZones({ Z1: 4, Z2: 0, Z3: 0, Z4: 0 }).zones_of_change, 'STATUS_QUO');
  assert.equal(E.scoreZones({ Z1: 0, Z2: 0, Z3: 0, Z4: 3 }).zones_of_change, 'INNOVATION');
});
test('Zones: low confidence → UNKNOWN', () => {
  const r = E.scoreZones({ Z1: 3, Z2: 3, Z3: 1, Z4: 0 });
  assert.equal(r.zones_of_change, 'UNKNOWN');
  assert.equal(r.zone_confidence_0_1, 0);
});

test('Bridges: highest dim wins with confidence', () => {
  const r = E.scoreBridges({ E1: 4, E2: 4, NZ1: 1, NZ2: 1, NB1: 0, NB2: 0 });
  assert.equal(r.bridges_phase, 'ENDINGS');
  assert.equal(r.bridges_confidence_0_1, 0.75);
});
test('Bridges: tie → UNKNOWN (confidence 0)', () => {
  assert.equal(E.scoreBridges({ E1: 3, E2: 3, NZ1: 3, NZ2: 3, NB1: 0, NB2: 0 }).bridges_phase, 'UNKNOWN');
});

test('Persona mode with tie-break [2,3,1,4]', () => {
  assert.equal(E.scorePersona({ P1: 1, P2: 1, P3: 1, P4: 4 }).persona_label, 'MOVER_EARLY_ADAPTER');
  assert.equal(E.scorePersona({ P1: 1, P2: 3, P3: 1, P4: 3 }).persona_label, 'CONTROLLER_RISK_SENTINEL');
  assert.equal(E.scorePersona({ P1: 4, P2: 2, P3: 4, P4: 2 }).persona_label, 'WAITER_PROOF_SEEKER');
  assert.equal(E.scorePersona({}).persona_label, null);
});

test('POD override needs low readiness AND load ≥2.5', () => {
  assert.equal(E.scorePOD({ P1: 1, P2: 1, P3: 1 }, 2.5).pod_route_override, 'REGULATE_FIRST');
  assert.equal(E.scorePOD({ P1: 1, P2: 1, P3: 1 }, 2.4).pod_route_override, null);
  assert.equal(E.scorePOD({ P1: 2, P2: 2, P3: 2 }, 4).pod_route_override, null);
});

test('computeConfidence formula and defaults', () => {
  assert.equal(E.computeConfidence(4, 4), 5);
  assert.equal(E.computeConfidence(0, 0), 0);
  assert.equal(E.computeConfidence(null, null), 3); // (2/4)*5 = 2.5 → 3
  assert.equal(E.computeConfidence(2, 0), 2); // 1.4/4*5 = 1.75 → 2
});

test('scoreDiagnose assembles full result and final route', () => {
  const r = E.scoreDiagnose({
    ADKAR_BARRIER: adkar(3, 3, 3, 1, 3),
    CHANGE_LOAD: { L1: 2, L2: 2, L3: 2, L4: 2, L5: 2, L6: 2 },
    GOVERNANCE_CLARITY: { G1: 4, G2: 4, G3: 4, G4: 4, G5: 4, G6: 4 },
    ZONES_OF_CHANGE: { Z1: 0, Z2: 4, Z3: 1, Z4: 0 },
    BRIDGES_PHASE: { E1: 0, E2: 0, NZ1: 4, NZ2: 4, NB1: 0, NB2: 0 },
    POINT_OF_DECISION: { P1: 1, P2: 1, P3: 1 },
  }, 'INDIVIDUAL');
  assert.equal(r.input_echo.role, 'INDIVIDUAL');
  assert.equal(r.input_echo.signals.barrier_tag, 'ABILITY');
  assert.equal(r.input_echo.signals.clarity, 5);
  assert.equal(r.coach.where_you_likely_are.bridges_phase, 'NEUTRAL_ZONE');
  assert.equal(r.coach.where_you_likely_are.zones_of_change, 'DISRUPTION');
  assert.equal(r._internal.route_hint, 'MICRO_MOVE_ONLY');
  assert.equal(r._internal.pod_route_override, null); // load 2.0 < 2.5
  assert.equal(r._internal.final_route_hint, 'MICRO_MOVE_ONLY');
  assert.equal(r._internal.valence, null);
  assert.equal(r._internal.mode, 'FULL');
});
test('scoreDiagnose: POD override beats load hint', () => {
  const r = E.scoreDiagnose({ CHANGE_LOAD: { L1: 3, L2: 3, L4: 2 }, POINT_OF_DECISION: { P1: 0, P2: 1, P3: 1 } });
  assert.equal(r._internal.final_route_hint, 'REGULATE_FIRST');
  assert.equal(r._internal.pod_route_override, 'REGULATE_FIRST');
});

test('Quick check maps answers deterministically', () => {
  const r = E.scoreQuick({ valence: 'OVERWHELMED', barrier: 'KNOWLEDGE', bridge: 'NEUTRAL_ZONE' }, 'PEOPLE_LEADER');
  assert.equal(r.input_echo.signals.barrier_tag, 'KNOWLEDGE');
  assert.equal(r.coach.where_you_likely_are.bridges_phase, 'NEUTRAL_ZONE');
  assert.equal(r._internal.final_route_hint, 'REGULATE_FIRST');
  assert.equal(r._internal.mode, 'QUICK');
  assert.equal(r._internal.valence, 'OVERWHELMED');
  assert.equal(E.scoreQuick({ valence: 'NEGATIVE', barrier: 'DESIRE', bridge: 'ENDINGS' })._internal.final_route_hint, 'MICRO_MOVE_ONLY');
  assert.equal(E.scoreQuick({ valence: 'POSITIVE', barrier: 'ABILITY', bridge: 'ENDINGS' }).coach.where_you_likely_are.zones_of_change, 'DISRUPTION');
});

test('Change curve geometry', () => {
  assert.equal(C.curveY(0.5), 220);
  assert.equal(C.curveY(0), 60);
  assert.equal(C.curveY(1), 60);
  assert.ok(Math.abs(C.adoptionCurveY(0) - 60) < 1e-9);
  assert.equal(C.buildCurvePath(C.curveY, 800, 2), '0.0,60.0 400.0,220.0 800.0,60.0');
});
test('Stage mapping', () => {
  assert.equal(C.positionFromZone('ADOPTION'), 0.7);
  assert.equal(C.positionFromZone('UNKNOWN'), 0.5);
  assert.equal(C.stageFromPosition(0.1).id, 'STATUS_QUO');
  assert.equal(C.stageFromPosition(0.2).id, 'DISRUPTION');
  assert.equal(C.stageFromPosition(1).id, 'INNOVATION');
  assert.equal(C.stageFromPosition(0.5).verb, 'Persist');
});

test('Plan utils', () => {
  const id = P.generatePlanId();
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(P.themeVariant('abc'), P.themeVariant('abc'));
  for (let i = 0; i < 50; i++) { const v = P.themeVariant(P.generatePlanId()); assert.ok(v >= 0 && v <= 5); }
  assert.ok(P.getPlanTheme('x').bg.startsWith('bg-'));
});

import { scoreAnswers } from '../reactionProfile.js';
test('Reaction profile mode with tie-break [MOVE,WAIT,MINIMIZE,RESIST,QUIT]', () => {
  assert.equal(scoreAnswers(['RESIST', 'RESIST', 'MOVE', 'QUIT']), 'RESIST');
  assert.equal(scoreAnswers(['MINIMIZE', 'WAIT', 'MINIMIZE', 'WAIT']), 'WAIT');
  assert.equal(scoreAnswers(['QUIT', 'MOVE', 'RESIST', 'WAIT']), 'MOVE');
});
