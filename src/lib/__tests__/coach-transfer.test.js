import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { queryTerms, searchCoach, stem } from '../coachSearch.js';
import { buildPlanPayload, codeFromHash, decodeTransfer, encodeTransfer, QR_MAX_URL, transferUrl } from '../planTransfer.js';

const lib = JSON.parse(readFileSync(new URL('../../../public/content/coach_library_seed.json', import.meta.url), 'utf8'));
const top = (q, role = 'PEOPLE_LEADER') => searchCoach(lib.items, q, role).results.map((i) => i.slug);

// ── Coach library ──
test('library has grown well past the original seven, with unique slugs', () => {
  assert.ok(lib.items.length >= 30);
  assert.equal(new Set(lib.items.map((i) => i.slug)).size, lib.items.length);
});
test('every guide carries search keywords and framing for both roles', () => {
  for (const i of lib.items) {
    assert.ok(i.keywords?.length >= 5, i.slug);
    assert.ok(i.role_specific_framing.INDIVIDUAL && i.role_specific_framing.PEOPLE_LEADER, i.slug);
  }
});
test('stop words drop and word forms meet', () => {
  assert.deepEqual(queryTerms('How do I deal with pushback?'), ['deal', 'pushback']);
  assert.equal(stem('resisting'), stem('resists'));
});
test('plain-language questions find the right guide first', () => {
  const cases = [
    ['my team is pushing back', 'working-with-resistance'],
    ['too much change at once', 'change-fatigue'],
    ['layoffs', 'after-layoffs'],
    ['how do I tell my team about the reorg', 'communicating-change'],
    ['I feel burned out', 'recognizing-burnout'],
    ['how to build a new habit', 'if-then-plans'],
    ['how to give feedback', 'feedback-sbi'],
    ['measure adoption', 'measuring-adoption'],
    ['uncertain about my job', 'coping-with-uncertainty'],
    ['imposter', 'self-compassion'],
  ];
  for (const [q, slug] of cases) assert.equal(top(q)[0], slug, q);
});
test('role filtering still applies, with matches for the other role offered separately', () => {
  const r = searchCoach(lib.items, 'coaching someone who is struggling', 'INDIVIDUAL');
  assert.ok(!r.results.some((i) => i.slug === 'coaching-through-change'));
  assert.ok(r.otherRole.some((i) => i.slug === 'coaching-through-change'));
});
test('nonsense still falls back to closest items', () => {
  const r = searchCoach(lib.items, 'zebra', 'PEOPLE_LEADER');
  assert.equal(r.results.length, 0);
  assert.equal(r.closest.length, 3);
});

// ── Transfer ──
const state = {
  planId: 'abcdef1234567890', role: 'INDIVIDUAL', reflection: 'Talk to my team Monday.',
  currentDiagnosis: null,
  savedPlan: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`move:m${i}`, {
    key: `move:m${i}`, source: 'Next Best Move', title: `Step ${i}: explain the why to the team`, why: 'People need the reason before the plan.',
    steps: ['Book 15 minutes', 'Explain the why', 'Ask for questions'], saved_at: `2026-12-1${i}T09:00:00.000Z`, done: i === 0,
  }])),
};
test('a plan survives the round trip through a link', async () => {
  const code = await encodeTransfer(buildPlanPayload(state));
  assert.match(code, /^v1\.[A-Za-z0-9_-]+$/);
  const back = await decodeTransfer(code);
  assert.equal(back.error, null);
  assert.equal(back.items.length, 8);
  assert.equal(back.items.find((i) => i.key === 'move:m0').done, true);
  assert.equal(back.reflection, 'Talk to my team Monday.');
});
test('a typical plan fits in a QR code', async () => {
  const url = transferUrl('https://change-gps.vercel.app', await encodeTransfer(buildPlanPayload(state)));
  assert.ok(url.length < QR_MAX_URL, `${url.length}`);
});
test('broken or foreign codes are refused, not thrown', async () => {
  for (const c of [null, '', 'v2.abc', 'v1.!!!', 'v1.AAAA']) assert.ok((await decodeTransfer(c)).error, String(c));
});
test('the code is read from the hash', () => {
  assert.equal(codeFromHash('#plan=v1.abc'), 'v1.abc');
  assert.equal(codeFromHash('#x=1&plan=v1.abc'), 'v1.abc');
  assert.equal(codeFromHash(''), null);
});
