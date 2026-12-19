// Post-simulation debrief: ties a practice choice back to the person's own
// diagnosed barrier and load. Deterministic; no randomness.

import { MOVES } from '../data/moves.js';
import { BARRIER_LABELS } from './labels.js';

const area = (tag) => BARRIER_LABELS[tag] ?? tag;

function readDiagnosis(diagnosis) {
  if (!diagnosis) return null;
  const barrierTag = diagnosis.input_echo?.signals?.barrier_tag;
  if (!barrierTag || !MOVES[barrierTag]) return null;
  return {
    barrierTag,
    noSingleBarrier: diagnosis.coach?.where_you_likely_are?.adkar_barrier === 'UNKNOWN',
    hint: diagnosis._internal?.final_route_hint ?? 'NORMAL',
  };
}

function loadLine(hint, pressureCount, total) {
  if (hint === 'NORMAL') return null;
  const state = hint === 'REGULATE_FIRST' ? 'high' : 'stretched';
  if (pressureCount > 0) {
    return total > 1
      ? `${pressureCount} of your ${total} choices added pressure. Your own load reads ${state}, and pressure lands hardest on people in that state, including you.`
      : `This choice adds pressure. Your own load reads ${state}, and pressure lands hardest on people in that state, including you.`;
  }
  return `None of this adds much pressure, which suits your own ${state} load right now.`;
}

function result(d, lines) {
  const move = MOVES[d.barrierTag];
  return {
    needsDiagnosis: false,
    lines: lines.filter(Boolean),
    move: { barrier: d.barrierTag, title: move.title, firstStep: move.steps[0] },
    moveLabel: d.noSingleBarrier ? 'Your move for your lowest area' : 'Your matched move',
  };
}

/** Debrief for one branching-scenario choice. */
export function debriefChoice(choice, diagnosis) {
  const d = readDiagnosis(diagnosis);
  if (!d) return { needsDiagnosis: true, lines: [], move: null };
  const yours = d.noSingleBarrier ? `your lowest area, ${area(d.barrierTag)}` : `your barrier, ${area(d.barrierTag)}`;
  const match = choice.targets === d.barrierTag
    ? `This choice works on ${area(choice.targets)}, which is ${yours}. In your real situation, this is the right lever.`
    : `This choice works on ${area(choice.targets)}. Your own diagnosis points to ${yours}. Ask yourself what the ${area(d.barrierTag)} version of this move would look like for you.`;
  return result(d, [match, loadLine(d.hint, choice.pressure ? 1 : 0, 1)]);
}

/** Debrief for a full Curve Sim run (the options picked, in order). */
export function debriefRun(options, diagnosis) {
  const d = readDiagnosis(diagnosis);
  if (!d) return { needsDiagnosis: true, lines: [], move: null };
  const worked = [...new Set(options.map((o) => o.targets))];
  const hit = worked.includes(d.barrierTag);
  const yours = d.noSingleBarrier ? `lowest area, ${area(d.barrierTag)}` : `barrier, ${area(d.barrierTag)}`;
  const coverage = hit
    ? `Your decisions worked on ${worked.map(area).join(', ')}, including your own ${yours}.`
    : `Your decisions worked on ${worked.map(area).join(', ')}. None of them touched your own ${yours}, which is where your real change is most likely stuck.`;
  const pressure = options.filter((o) => o.pressure).length;
  return result(d, [coverage, loadLine(d.hint, pressure, options.length)]);
}
