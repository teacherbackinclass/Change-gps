export const MOVES = {
  AWARENESS: {
    title: 'Name the change in one sentence',
    why: 'People can not commit to a change they can not describe. One clear sentence turns noise into a target.',
    minutes: 10,
    steps: [
      'Write the change as: "We are changing ___ so that ___ by ___."',
      'Write down what is NOT changing.',
      'Share your sentence with one person and ask if it matches their understanding.',
    ],
    role_framing: {
      INDIVIDUAL: 'If you can not fill in the blanks, that is your question to ask your manager.',
      PEOPLE_LEADER: 'If your sentence differs from your team\'s, close that gap before anything else.',
    },
  },
  DESIRE: {
    title: 'Build a WIIFM map',
    why: 'Motivation follows meaning. Naming real benefits and an honest fear makes the change worth the effort.',
    minutes: 15,
    steps: [
      'List 2 benefits for you or your team.',
      'List 2 benefits for the organization.',
      'Name 1 fear or loss, out loud or on paper.',
    ],
    role_framing: {
      INDIVIDUAL: 'Be specific about what is in it for you, even if it is small.',
      PEOPLE_LEADER: 'Build this with your team, not for them. Their fear is the most useful line.',
    },
  },
  KNOWLEDGE: {
    title: 'Run one micro-training (15 min)',
    why: 'Knowledge gaps close fastest with short, hands-on practice on the one step that matters most.',
    minutes: 15,
    steps: [
      'Pick the one critical step people get wrong.',
      'Run a 15-minute demo plus a short hands-on exercise.',
      'Capture the top 3 questions that come up.',
    ],
    role_framing: {
      INDIVIDUAL: 'Ask a colleague who knows the step to walk you through it for 15 minutes.',
      PEOPLE_LEADER: 'Run it in your next team meeting. Send the top 3 questions upstream.',
    },
  },
  ABILITY: {
    title: 'Start a friction log',
    why: 'Knowing and doing are different. A friction log turns vague struggle into fixable problems.',
    minutes: 10,
    steps: [
      'Write the exact step where the new way breaks down.',
      'Record what you tried.',
      'Route it to an owner with a date.',
    ],
    role_framing: {
      INDIVIDUAL: 'Log it the moment it happens. Bring the log to your next 1:1.',
      PEOPLE_LEADER: 'Collect friction logs from your team weekly and clear one blocker each week.',
    },
  },
  REINFORCEMENT: {
    title: 'Create a reinforcement loop',
    why: 'Without reinforcement, people drift back. A loop catches the slip and rewards the new way.',
    minutes: 15,
    steps: [
      'Name the behavior that is slipping.',
      'Name what will catch the slip (a check, a metric, a reminder).',
      'Build recognition into an existing workflow or meeting.',
    ],
    role_framing: {
      INDIVIDUAL: 'Set a weekly reminder to check you are still using the new way.',
      PEOPLE_LEADER: 'Recognize one person using the new way in every team meeting for a month.',
    },
  },
};

export function moveToPlanItem(barrier, role) {
  const m = MOVES[barrier];
  return {
    key: `move:${barrier}`,
    source: 'Next Best Move',
    title: m.title,
    why: `${m.why} ${m.role_framing[role]}`,
    steps: m.steps,
  };
}
