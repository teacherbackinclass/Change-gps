import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../diagnoseEngine.js';
import { doNextFraming } from '../doNextFraming.js';
import { debriefChoice, debriefRun } from '../simDebrief.js';
import { migrateSavedPlan, parsePlanImport, snapshotFor, toolPlanItem } from '../planItems.js';
import { SCENARIOS, CURVE_DECISIONS } from '../../data/simulator.js';

const adkar = (a, d, k, ab, r) => ({ ADKAR_A1: a, ADKAR_A2: a, ADKAR_D1: d, ADKAR_D2: d, ADKAR_K1: k, ADKAR_K2: k, ADKAR_AB1: ab, ADKAR_AB2: ab, ADKAR_R1: r, ADKAR_R2: r });
const HIGH_LOAD = { L1: 4, L2: 4, L3: 0, L4: 4, L5: 0, L6: 0 };
const MID_LOAD = { L1: 2, L2: 2, L3: 2, L4: 2, L5: 2, L6: 2 };
const full = (a, load) => E.scoreDiagnose({ ADKAR_BARRIER: a, CHANGE_LOAD: load }, 'INDIVIDUAL', 'FULL');

// ── Contradictory-state guardrails ──
test('no single barrier + high load is framed as load, not a barrier', () => {
  const d = full(adkar(4, 3, 4, 2.5, 4), HIGH_LOAD);
  assert.equal(d.coach.where_you_likely_are.adkar_barrier, 'UNKNOWN');
  assert.equal(d._internal.final_route_hint, 'REGULATE_FIRST');
  const f = doNextFraming(d);
  assert.equal(f.kind, 'LOAD_NOT_BARRIER_REGULATE');
  assert.equal(f.badgePrefix, 'Lowest area');
  assert.equal(f.barrierTag, 'ABILITY');
  assert.equal(f.stepsToShow, 'FIRST');
  assert.ok(f.moveIsOptional);
  assert.match(f.body, /not a sign you got the change wrong/);
});
test('no single barrier + micro-move load', () => {
  const f = doNextFraming(full(adkar(4, 3, 4, 2.5, 4), MID_LOAD));
  assert.equal(f.kind, 'LOAD_NOT_BARRIER_MICRO');
  assert.equal(f.stepsToShow, 'FIRST');
  assert.equal(f.moveIsOptional, false);
});
test('named barrier + normal load shows all steps with no extra copy', () => {
  const f = doNextFraming(full(adkar(1, 3, 3, 3, 3), {}));
  assert.equal(f.kind, 'BARRIER_NORMAL');
  assert.equal(f.badgePrefix, 'Barrier');
  assert.equal(f.stepsToShow, 'ALL');
  assert.equal(f.body, null);
});
test('no diagnosis falls back to stored barrier', () => {
  const f = doNextFraming(null, 'KNOWLEDGE');
  assert.equal(f.kind, 'NO_DIAGNOSIS');
  assert.equal(f.barrierTag, 'KNOWLEDGE');
});

// ── Simulator debrief ──
test('debrief asks for a diagnosis when there is none', () => {
  assert.equal(debriefChoice(SCENARIOS[0].choices[0], null).needsDiagnosis, true);
});
test('debrief notes a match with the diagnosed barrier', () => {
  const d = full(adkar(1, 3, 3, 3, 3), {});
  const db = debriefChoice(SCENARIOS[0].choices[0], d); // targets AWARENESS
  assert.match(db.lines[0], /which is your barrier, Awareness/);
  assert.equal(db.move.barrier, 'AWARENESS');
  assert.equal(db.lines.length, 1);
});
test('debrief flags pressure when own load is high', () => {
  const d = full(adkar(3, 1, 3, 3, 3), HIGH_LOAD);
  const pushy = SCENARIOS[1].choices.find((c) => c.pressure);
  const db = debriefChoice(pushy, d);
  assert.match(db.lines.join(' '), /adds pressure\. Your own load reads high/);
});
test('curve run debrief reports missed barrier', () => {
  const d = full(adkar(3, 1, 3, 3, 3), {});
  const run = CURVE_DECISIONS.map((dec) => dec.options[0]);
  const db = debriefRun(run, d);
  assert.match(db.lines[0], /None of them touched your own barrier, Desire/);
});

// ── Structured plan items ──
const topic = { slug: 'stakeholder-map', title: 'Stakeholder Map', tool_component: 'StakeholderMap' };
test('toolPlanItem keys by slug and keeps a snapshot', () => {
  const it = toolPlanItem(topic, { title: 't', why: 'w', steps: ['s'], data: { stakeholders: [{ name: 'A' }] } });
  assert.equal(it.key, 'tool:stakeholder-map');
  assert.deepEqual(snapshotFor({ [it.key]: it }, topic), { stakeholders: [{ name: 'A' }] });
  assert.equal(snapshotFor({ [it.key]: it }, { ...topic, tool_component: 'Other' }), null);
});
test('legacy tool keys migrate', () => {
  const out = migrateSavedPlan({ 'tool:next-step': { key: 'tool:next-step', title: 'x' }, 'move:AWARENESS': { key: 'move:AWARENESS', title: 'y' } });
  assert.deepEqual(Object.keys(out).sort(), ['move:AWARENESS', 'tool:next-step-builder']);
  assert.equal(out['tool:next-step-builder'].key, 'tool:next-step-builder');
});
test('import round-trips an export and skips junk', () => {
  const it = toolPlanItem(topic, { title: 't', why: 'w', steps: ['s'], data: { stakeholders: [] } });
  const d = full(adkar(1, 3, 3, 3, 3), {});
  const text = JSON.stringify({ items: [it, { key: 'evil', title: 'x' }, { key: 'map:stage' }, 42], diagnosis: d });
  const r = parsePlanImport(text);
  assert.equal(r.error, null);
  assert.equal(r.items.length, 1);
  assert.equal(r.skipped, 3);
  assert.deepEqual(r.items[0].snapshot.data, { stakeholders: [] });
  assert.ok(r.diagnosis);
});
test('import rejects non-plan files', () => {
  assert.match(parsePlanImport('nope').error, /not valid JSON/);
  assert.match(parsePlanImport('{"a":1}').error, /not a Change GPS plan/);
});
