// What the two optional Full Read modules tell the person. Keys match the
// engine's persona_label values and readiness bands.

export const PERSONAS = {
  MOVER_EARLY_ADAPTER: {
    label: 'Early mover',
    summary: 'You tend to jump in and try new things early.',
    watch_for: 'Moving faster than the people around you, or burning out on a change that keeps shifting.',
    role_framing: {
      INDIVIDUAL: 'Your energy helps others see it can work. Share what you learn, and check you are not carrying more than your share.',
      PEOPLE_LEADER: 'Use your momentum to show the way, but slow down enough to bring the cautious people with you.',
    },
  },
  WAITER_PROOF_SEEKER: {
    label: 'Proof seeker',
    summary: 'You tend to wait for evidence that the change works before you commit.',
    watch_for: 'Waiting so long that the change happens to you instead of with you.',
    role_framing: {
      INDIVIDUAL: 'Ask for one concrete example or result, then try the smallest piece yourself so you have your own proof.',
      PEOPLE_LEADER: 'Your team may be waiting for your signal. Share early wins and real examples, even small ones.',
    },
  },
  CONTROLLER_RISK_SENTINEL: {
    label: 'Risk spotter',
    summary: 'You tend to look first for what could go wrong.',
    watch_for: 'Your concerns being heard as resistance, or risks staying in your head instead of reaching someone who can act.',
    role_framing: {
      INDIVIDUAL: 'Your risk radar is useful. Write the top two risks down and route them to the person who owns them.',
      PEOPLE_LEADER: 'Give risks a proper channel, such as a short risk log, so your caution improves the change instead of stalling it.',
    },
  },
  WITHDRAWN_CHECKED_OUT: {
    label: 'Pulling back',
    summary: 'You tend to keep your head down when change arrives.',
    watch_for: 'Losing your voice in decisions that affect you, and the stress of staying quiet.',
    role_framing: {
      INDIVIDUAL: 'Start small: one question to one trusted person. Pulling back often means the load is too high, so look after that first.',
      PEOPLE_LEADER: 'If you are pulling back, your team will notice. Find one peer or coach to talk it through before you lead others through it.',
    },
  },
};

/** Readiness to act, from the point-of-decision mean (0-4). */
export function readinessBand(pod_mean_0_4) {
  if (typeof pod_mean_0_4 !== 'number') return null;
  if (pod_mean_0_4 < 2) return 'LOW';
  if (pod_mean_0_4 < 3) return 'SOME';
  return 'READY';
}

export const READINESS = {
  LOW: { label: 'Not ready yet', body: 'You are not sure a step will help or that you have support. That is useful to know. Start with support before action.' },
  SOME: { label: 'Partly ready', body: 'You could take a step, with some doubts. Keep it small and line up one person to check in with.' },
  READY: { label: 'Ready to act', body: 'You feel ready, believe it will matter and have support. Pick your step and put a date on it.' },
};
