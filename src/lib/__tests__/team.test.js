import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../diagnoseEngine.js';
import { readinessBand } from '../../data/personas.js';
import { aggregateTeam, buildTeamSummary, mergeSummaries, parseTeamSummary, SUMMARY_FORMAT } from '../teamSummary.js';

const adkar = (a, d, k, ab, r) => ({ ADKAR_A1: a, ADKAR_A2: a, ADKAR_D1: d, ADKAR_D2: d, ADKAR_K1: k, ADKAR_K2: k, ADKAR_AB1: ab, ADKAR_AB2: ab, ADKAR_R1: r, ADKAR_R2: r });
const HIGH_LOAD = { L1: 4, L2: 4, L3: 0, L4: 4, L5: 0, L6: 0 };
const person = (id, barrierIdx, load = {}, now = '2026-12-19T10:00:00Z') => {
  const v = [3, 3, 3, 3, 3]; v[barrierIdx] = 0;
  const d = E.scoreDiagnose({ ADKAR_BARRIER: adkar(...v), CHANGE_LOAD: load, PERSONA_CLASSIFIER: { P1: 2, P2: 2 }, POINT_OF_DECISION: { P1: 4, P2: 4, P3: 3 } }, 'INDIVIDUAL', 'FULL');
  return parseTeamSummary(JSON.stringify(buildTeamSummary(d, { id, now: new Date(now) }))).summary;
};

test('summary holds results only, no item answers', () => {
  const d = E.scoreDiagnose({ ADKAR_BARRIER: adkar(0, 3, 3, 3, 3) }, 'INDIVIDUAL', 'FULL');
  const s = buildTeamSummary(d, { name: '  Sam  ', id: 'abc', planProgress: { done: 1, total: 3 } });
  assert.equal(s.format, SUMMARY_FORMAT);
  assert.equal(s.name, 'Sam');
  assert.equal(s.barrier, 'AWARENESS');
  assert.deepEqual(s.plan_progress, { done: 1, total: 3 });
  const text = JSON.stringify(s);
  assert.ok(!/ADKAR_A1|"L1"|responses/.test(text));
});

test('quick check summaries leave clarity empty', () => {
  const s = buildTeamSummary(E.scoreQuick({ valence: 'NEUTRAL', barrier: 'DESIRE', bridge: 'ENDINGS' }, 'INDIVIDUAL'), { id: 'q' });
  assert.equal(s.mode, 'QUICK');
  assert.equal(s.clarity_0_5, null);
});

test('parse rejects other files and cleans bad values', () => {
  assert.match(parseTeamSummary('nope').error, /JSON/);
  assert.match(parseTeamSummary('{"format":"change-gps-plan"}').error, /not a Change GPS team summary/);
  assert.match(parseTeamSummary(JSON.stringify({ format: SUMMARY_FORMAT, format_version: 2 })).error, /version/);
  const { summary } = parseTeamSummary(JSON.stringify({ format: SUMMARY_FORMAT, format_version: 1, id: 'x', barrier: 'DESIRE', zone: 'MARS', clarity_0_5: 9, plan_progress: { done: 5, total: 2 }, persona: '<b>' }));
  assert.equal(summary.zone, 'UNKNOWN');
  assert.equal(summary.clarity_0_5, null);
  assert.equal(summary.plan_progress, null);
  assert.equal(summary.persona, null);
});

test('a newer file from the same person replaces the older one', () => {
  const a1 = person('a', 0, {}, '2026-12-01T00:00:00Z');
  const a2 = person('a', 1, {}, '2026-12-10T00:00:00Z');
  const b = person('b', 2);
  let r = mergeSummaries([], [a1, b]);
  assert.equal(r.added, 2);
  r = mergeSummaries(r.list, [a2]);
  assert.equal(r.replaced, 1);
  assert.equal(r.list.find((s) => s.id === 'a').barrier, 'DESIRE');
  r = mergeSummaries(r.list, [a1, a2]); // older or same file does not win
  assert.equal(r.list.find((s) => s.id === 'a').barrier, 'DESIRE');
  assert.equal(r.unchanged, 2);
});

test('aggregate counts, small-group flag and focus on top barrier', () => {
  const agg = aggregateTeam([person('a', 2), person('b', 2), person('c', 0), person('d', 4)]);
  assert.equal(agg.n, 4);
  assert.equal(agg.small_group, false);
  assert.equal(agg.barriers.KNOWLEDGE, 2);
  assert.equal(agg.focus.kind, 'BARRIER');
  assert.equal(agg.focus.barrier, 'KNOWLEDGE');
  assert.equal(agg.focus.share, 0.5);
  assert.equal(agg.personas.WAITER_PROOF_SEEKER, 4);
  assert.equal(agg.readiness.READY, 4);
  assert.equal(aggregateTeam([person('a', 0)]).small_group, true);
  assert.equal(aggregateTeam([]).focus, null);
});

test('focus switches to load when a third or more need to regulate first', () => {
  const agg = aggregateTeam([person('a', 1, HIGH_LOAD), person('b', 1), person('c', 1)]);
  assert.equal(agg.overloaded, 1);
  assert.equal(agg.focus.kind, 'LOAD');
  assert.equal(agg.focus.barrier, 'DESIRE');
});

test('readiness bands', () => {
  assert.equal(readinessBand(null), null);
  assert.equal(readinessBand(1.9), 'LOW');
  assert.equal(readinessBand(2), 'SOME');
  assert.equal(readinessBand(3), 'READY');
});
