// Explains how the ADKAR read and the capacity (load) read fit together, so the
// Next Best Move page never contradicts itself. Pure and deterministic.

const LOW_LOAD = 'NORMAL';

export function doNextFraming(diagnosis, fallbackBarrier = 'AWARENESS') {
  const barrierTag = diagnosis?.input_echo?.signals?.barrier_tag ?? fallbackBarrier ?? 'AWARENESS';
  const adkar = diagnosis?.coach?.where_you_likely_are?.adkar_barrier ?? null;
  const hint = diagnosis?._internal?.final_route_hint ?? LOW_LOAD;
  const noSingleBarrier = adkar === 'UNKNOWN';

  let kind;
  if (!diagnosis) kind = 'NO_DIAGNOSIS';
  else if (noSingleBarrier && hint === 'REGULATE_FIRST') kind = 'LOAD_NOT_BARRIER_REGULATE';
  else if (noSingleBarrier && hint === 'MICRO_MOVE_ONLY') kind = 'LOAD_NOT_BARRIER_MICRO';
  else if (noSingleBarrier) kind = 'NO_BARRIER_NORMAL';
  else if (hint === 'REGULATE_FIRST') kind = 'BARRIER_REGULATE';
  else if (hint === 'MICRO_MOVE_ONLY') kind = 'BARRIER_MICRO';
  else kind = 'BARRIER_NORMAL';

  const copy = FRAMING_COPY[kind];
  return {
    kind,
    barrierTag,
    hint,
    noSingleBarrier,
    badgePrefix: noSingleBarrier ? 'Lowest area' : 'Barrier',
    // When load is high, show only the first step as the commitment.
    stepsToShow: hint === LOW_LOAD ? 'ALL' : 'FIRST',
    moveIsOptional: hint === 'REGULATE_FIRST',
    title: copy?.title ?? null,
    body: copy?.body ?? null,
  };
}

export const FRAMING_COPY = {
  LOAD_NOT_BARRIER_REGULATE: {
    title: 'You are not stuck. You are stretched.',
    body: 'Your answers do not point to one stuck area: you understand the change, mostly want it, and know roughly what to do. What stands out is how much you are carrying. That is a capacity signal, not a sign you got the change wrong. Steady yourself first. The move below is for later, when you have some room.',
  },
  LOAD_NOT_BARRIER_MICRO: {
    title: 'No single barrier, but limited room',
    body: 'Nothing in the change itself looks badly stuck. Your capacity is the constraint right now, so the move below is shrunk to its first step. Keeping momentum small is the right call, not a step backwards.',
  },
  NO_BARRIER_NORMAL: {
    title: 'No single barrier',
    body: 'All five areas look reasonably healthy. The move below targets your lowest area to keep things moving, not to fix a problem.',
  },
  BARRIER_REGULATE: {
    title: null,
    body: 'Your load is high, so treat this move as the next thing after you have steadied yourself.',
  },
  BARRIER_MICRO: null,
  BARRIER_NORMAL: null,
  NO_DIAGNOSIS: null,
};
