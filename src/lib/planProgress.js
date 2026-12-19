// Follow-up helpers: unsaved-work detection, done counts, check-in dates,
// calendar files and diagnosis history. Pure functions, so they run under
// `node --test`.
import { BARRIER_LABELS, ZONE_LABELS, label } from './labels.js';

const ZONE_ORDER = ['STATUS_QUO', 'DISRUPTION', 'ADAPTATION', 'ADOPTION', 'INNOVATION'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True when the tab holds work that a refresh or close would erase. */
export function hasUnsavedWork(state) {
  if (state.hasProfile) return false;
  return !!state.currentDiagnosis || Object.keys(state.savedPlan ?? {}).length > 0
    || !!state.reflection?.trim() || !!state.diagnoseDraft;
}

/** { done, total } across saved plan items. */
export function planProgress(savedPlan = {}) {
  const items = Object.values(savedPlan);
  return { done: items.filter((it) => it.done).length, total: items.length };
}

/** A plan item's check-in date (YYYY-MM-DD) or null. */
export function checkInDate(item) {
  const d = item?.check_in_date ?? item?.snapshot?.data?.check_in_date;
  return typeof d === 'string' && DATE_RE.test(d) ? d : null;
}

/** Today as YYYY-MM-DD in local time. */
export function localToday(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/**
 * Where a check-in stands: null (no date), DONE, OVERDUE, TODAY, SOON (within
 * 3 days) or LATER.
 */
export function checkInStatus(item, today = localToday()) {
  const date = checkInDate(item);
  if (!date) return null;
  if (item.done) return 'DONE';
  if (date < today) return 'OVERDUE';
  if (date === today) return 'TODAY';
  const days = (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000;
  return days <= 3 ? 'SOON' : 'LATER';
}

/** Human-readable date, e.g. "Mon, Dec 21". */
export function formatDate(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

const icsEscape = (s) => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** An all-day calendar event (.ics text) for an item's check-in, or null. */
export function checkInIcs(item, stamp = new Date()) {
  const date = checkInDate(item);
  if (!date) return null;
  const start = date.replace(/-/g, '');
  const next = new Date(Date.UTC(...date.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0))) + 86400000);
  const end = next.toISOString().slice(0, 10).replace(/-/g, '');
  const dtstamp = stamp.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const desc = [item.why, ...(item.steps ?? [])].filter(Boolean).join('\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Change GPS//Plan//EN', 'BEGIN:VEVENT',
    `UID:${icsEscape(item.key)}-${start}@change-gps`, `DTSTAMP:${dtstamp}`,
    `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${icsEscape(`Check in: ${item.title}`)}`, `DESCRIPTION:${icsEscape(desc)}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

/** One history entry, flattened for display. */
export function historyRow(d) {
  const w = d.coach.where_you_likely_are;
  return {
    saved_at: d.saved_at ?? null,
    mode: d._internal?.mode ?? 'FULL',
    barrier: w.adkar_barrier === 'UNKNOWN' ? label(BARRIER_LABELS, d.input_echo.signals.barrier_tag) : label(BARRIER_LABELS, w.adkar_barrier),
    zone: w.zones_of_change,
    route: d._internal?.final_route_hint ?? 'NORMAL',
  };
}

/**
 * Compare the newest diagnosis with the most recent earlier one that has a
 * known zone. Returns null when there is nothing to compare.
 */
export function historyTrend(history = []) {
  const [latest, ...rest] = history;
  const toIdx = ZONE_ORDER.indexOf(latest?.coach?.where_you_likely_are?.zones_of_change);
  if (toIdx < 0) return null;
  const prev = rest.find((d) => ZONE_ORDER.includes(d.coach?.where_you_likely_are?.zones_of_change));
  if (!prev) return null;
  const fromIdx = ZONE_ORDER.indexOf(prev.coach.where_you_likely_are.zones_of_change);
  const from = label(ZONE_LABELS, ZONE_ORDER[fromIdx]);
  const to = label(ZONE_LABELS, ZONE_ORDER[toIdx]);
  if (toIdx > fromIdx) return { direction: 'FORWARD', from, to, since: prev.saved_at ?? null, text: `You've moved forward, from ${from} to ${to}.` };
  if (toIdx < fromIdx) return { direction: 'BACK', from, to, since: prev.saved_at ?? null, text: `You've moved back, from ${from} to ${to}. Setbacks are a normal part of change.` };
  return { direction: 'SAME', from, to, since: prev.saved_at ?? null, text: `You're still in ${to}, same as last time.` };
}
