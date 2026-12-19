import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../diagnoseEngine.js';
import { parsePlanImport } from '../planItems.js';
import { checkInDate, checkInIcs, checkInStatus, hasUnsavedWork, historyRow, historyTrend, planProgress } from '../planProgress.js';

const withZone = (zone, saved_at) => {
  const d = E.scoreDiagnose({}, 'INDIVIDUAL', 'FULL');
  return { ...d, saved_at, coach: { where_you_likely_are: { ...d.coach.where_you_likely_are, zones_of_change: zone } } };
};
const nsb = (date, extra = {}) => ({ key: 'tool:next-step-builder', title: 'Ask for the timeline', why: 'Success looks like: a date', steps: ['Do it'], snapshot: { data: { check_in_date: date } }, ...extra });

test('unsaved work: only when saving is off and something exists', () => {
  assert.equal(hasUnsavedWork({ hasProfile: false, currentDiagnosis: null, savedPlan: {} }), false);
  assert.equal(hasUnsavedWork({ hasProfile: false, currentDiagnosis: null, savedPlan: { a: {} } }), true);
  assert.equal(hasUnsavedWork({ hasProfile: false, currentDiagnosis: {}, savedPlan: {} }), true);
  assert.equal(hasUnsavedWork({ hasProfile: true, currentDiagnosis: {}, savedPlan: { a: {} } }), false);
});

test('plan progress counts done items', () => {
  assert.deepEqual(planProgress({ a: { done: true }, b: {}, c: { done: false } }), { done: 1, total: 3 });
  assert.deepEqual(planProgress({}), { done: 0, total: 0 });
});

test('check-in status by date', () => {
  const today = '2026-12-19';
  assert.equal(checkInStatus({ key: 'move:X' }, today), null);
  assert.equal(checkInStatus(nsb('2026-12-18'), today), 'OVERDUE');
  assert.equal(checkInStatus(nsb('2026-12-19'), today), 'TODAY');
  assert.equal(checkInStatus(nsb('2026-12-22'), today), 'SOON');
  assert.equal(checkInStatus(nsb('2026-12-23'), today), 'LATER');
  assert.equal(checkInStatus(nsb('2026-12-18', { done: true }), today), 'DONE');
  assert.equal(checkInDate(nsb('not-a-date')), null);
});

test('calendar file is a valid all-day event the day after, with escaping', () => {
  const ics = checkInIcs(nsb('2026-12-31', { title: 'Call Sam, then; plan' }), new Date('2026-12-19T05:00:00Z'));
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261231\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270101\r\n/);
  assert.match(ics, /SUMMARY:Check in: Call Sam\\, then\\; plan\r\n/);
  assert.match(ics, /DTSTAMP:20261219T050000Z\r\n/);
  assert.equal(checkInIcs({ key: 'move:X', title: 'x' }), null);
});

test('history trend compares newest with the last known zone', () => {
  assert.equal(historyTrend([]), null);
  assert.equal(historyTrend([withZone('ADOPTION')]), null);
  const fwd = historyTrend([withZone('ADOPTION'), withZone('UNKNOWN'), withZone('DISRUPTION', '2026-12-01T00:00:00Z')]);
  assert.equal(fwd.direction, 'FORWARD');
  assert.equal(fwd.from, 'Disruption');
  assert.equal(fwd.since, '2026-12-01T00:00:00Z');
  assert.equal(historyTrend([withZone('DISRUPTION'), withZone('ADAPTATION')]).direction, 'BACK');
  assert.equal(historyTrend([withZone('ADAPTATION'), withZone('ADAPTATION')]).direction, 'SAME');
  assert.equal(historyTrend([withZone('UNKNOWN'), withZone('ADAPTATION')]), null);
});

test('history row reads quick and full diagnoses', () => {
  const quick = E.scoreQuick({ valence: 'NEGATIVE', barrier: 'KNOWLEDGE', bridge: 'NEUTRAL_ZONE' }, 'INDIVIDUAL');
  const r = historyRow(quick);
  assert.equal(r.mode, 'QUICK');
  assert.equal(r.barrier, 'Knowledge');
});

test('import keeps done state and drops a bad done_at', () => {
  const { items } = parsePlanImport(JSON.stringify({ items: [
    { key: 'move:AWARENESS', title: 'A', done: true, done_at: '2026-12-18T10:00:00Z' },
    { key: 'move:DESIRE', title: 'B', done: true, done_at: 'nope' },
    { key: 'move:KNOWLEDGE', title: 'C', done: 'yes' },
  ] }));
  assert.equal(items[0].done, true);
  assert.equal(items[0].done_at, '2026-12-18T10:00:00Z');
  assert.equal(items[1].done, true);
  assert.equal(items[1].done_at, undefined);
  assert.equal(items[2].done, undefined);
});

test('import carries the reflection; unsaved work counts reflection and drafts', () => {
  assert.equal(parsePlanImport(JSON.stringify({ items: [], reflection: 'Ask more questions' })).reflection, 'Ask more questions');
  assert.equal(parsePlanImport(JSON.stringify({ items: [] })).reflection, '');
  assert.equal(hasUnsavedWork({ hasProfile: false, savedPlan: {}, reflection: 'x' }), true);
  assert.equal(hasUnsavedWork({ hasProfile: false, savedPlan: {}, reflection: '  ', diagnoseDraft: { index: 1 } }), true);
});
