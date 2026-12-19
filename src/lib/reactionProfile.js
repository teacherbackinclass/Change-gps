export const REACTION_CODES = ['MOVE', 'MINIMIZE', 'WAIT', 'RESIST', 'QUIT'];
const PRIORITY = ['MOVE', 'WAIT', 'MINIMIZE', 'RESIST', 'QUIT'];

export function scoreAnswers(answers) {
  const counts = Object.fromEntries(REACTION_CODES.map((c) => [c, 0]));
  for (const a of answers) if (a in counts) counts[a]++;
  let best = null;
  for (const c of PRIORITY) if (best === null || counts[c] > counts[best]) best = c;
  return best;
}

export const PROFILES = {
  MOVE: { title: 'Mover', color: 'teal', cls: 'border-teal-200 bg-teal-50 text-teal-900', route: 'NORMAL',
    summary: 'You lean in quickly and try the new way.', action: 'Channel your energy: share one early win and help someone who is slower to start.' },
  MINIMIZE: { title: 'Minimizer', color: 'sky', cls: 'border-sky-200 bg-sky-50 text-sky-900', route: 'NORMAL',
    summary: 'You tend to play down the change and carry on as usual.', action: 'Name one thing that really is different, and check you are ready for it.' },
  WAIT: { title: 'Waiter', color: 'indigo', cls: 'border-indigo-200 bg-indigo-50 text-indigo-900', route: 'NORMAL',
    summary: 'You hold back until you see proof it works.', action: 'Set a date to decide. Ask for one piece of evidence that would convince you.' },
  RESIST: { title: 'Resister', color: 'amber', cls: 'border-amber-200 bg-amber-50 text-amber-900', route: 'REGULATE_FIRST',
    summary: 'You push back, often because something important feels at risk.', action: 'Steady yourself first, then turn your main objection into a question for the change owner.' },
  QUIT: { title: 'Checked out', color: 'rose', cls: 'border-rose-200 bg-rose-50 text-rose-900', route: 'REGULATE_FIRST',
    summary: 'You feel like disengaging or leaving.', action: 'Regulate first. Then talk to someone you trust about what would need to change for you to stay engaged.' },
};
