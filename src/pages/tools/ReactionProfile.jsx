import { useEffect, useRef, useState } from 'react';
import { useAppState } from '../../AppState.jsx';
import { PROFILES, REACTION_CODES, scoreAnswers } from '../../lib/reactionProfile.js';
import { snapshotFor, toolPlanItem } from '../../lib/planItems.js';
import { Button, Card, FOCUS, LinkButton, SavedNote, SectionLabel } from '../../components/ui.jsx';

const OPTIONS = [
  { value: 'MOVE', label: 'Get started and try it' },
  { value: 'MINIMIZE', label: 'Carry on mostly as before' },
  { value: 'WAIT', label: 'Wait to see if it sticks' },
  { value: 'RESIST', label: 'Push back on it' },
  { value: 'QUIT', label: 'Think about getting out' },
];
const QUESTIONS = [
  'Your team announces a new way of working starting next month. You...',
  'Your main tool is replaced with one you have never used. You...',
  'Your manager changes and the new one has different priorities. You...',
  'A process you helped design is being scrapped. You...',
];

function answersFromSnapshot(data) {
  const a = Array.isArray(data?.answers) ? data.answers : [];
  return Object.fromEntries(a.map((v, i) => [i, v]).filter(([i, v]) => i < QUESTIONS.length && REACTION_CODES.includes(v)));
}

export default function ReactionProfile({ topic }) {
  const { state, dispatch } = useAppState();
  const [snap] = useState(() => snapshotFor(state.savedPlan, topic));
  const [answers, setAnswers] = useState(() => answersFromSnapshot(snap));
  const [result, setResult] = useState(() => (PROFILES[snap?.profile] ? snap.profile : null));
  const [saved, setSaved] = useState(false);
  const complete = QUESTIONS.every((_, i) => answers[i]);
  // Focus follows the swap between questions and result, so keyboard and
  // screen reader users are not dropped back at the top of the page.
  const resultHeading = useRef(null);
  const firstQuestion = useRef(null);
  const swapped = useRef(false);
  useEffect(() => {
    if (!swapped.current) return;
    (result ? resultHeading : firstQuestion).current?.focus();
  }, [result]);
  const show = (r) => { swapped.current = true; setResult(r); };

  if (result) {
    const p = PROFILES[result];
    return (
      <Card>
        <div className={`rounded-xl border p-5 ${p.cls}`}>
          <SectionLabel className="!text-current opacity-70">Your reaction profile</SectionLabel>
          <h2 ref={resultHeading} tabIndex={-1} className="mt-1 text-xl font-bold focus:outline-none">{p.title}</h2>
          <p className="mt-1 text-sm">{p.summary}</p>
        </div>
        {p.route === 'REGULATE_FIRST' && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
            <p className="font-bold">Regulate first</p>
            <p className="mt-1">Strong reactions are easier to work with once you feel steadier.</p>
            <LinkButton to="/regulate" variant="secondary" className="mt-2">Go to Regulate</LinkButton>
          </div>
        )}
        <SectionLabel className="mt-5">Recommended action</SectionLabel>
        <p className="mt-1 text-sm text-slate-700">{p.action}</p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button onClick={() => {
            dispatch({ type: 'SAVE_PLAN_ITEM', item: toolPlanItem(topic, { title: `Reaction profile: ${p.title}`, why: p.summary, steps: [p.action],
              data: { answers: QUESTIONS.map((_, i) => answers[i]), profile: result } }) });
            setSaved(true);
          }}>Save to Plan</Button>
          <Button variant="secondary" onClick={() => { setAnswers({}); setSaved(false); show(null); }}>Retake</Button>
          <SavedNote show={saved} />
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <ol className="space-y-6">
        {QUESTIONS.map((q, i) => (
          <li key={q}>
            <p ref={i === 0 ? firstQuestion : undefined} tabIndex={i === 0 ? -1 : undefined} className="mb-2 text-sm font-semibold text-slate-900 focus:outline-none">{i + 1}. {q}</p>
            <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={q}>
              {OPTIONS.map((o) => (
                <button key={o.value} type="button" aria-pressed={answers[i] === o.value} onClick={() => setAnswers((a) => ({ ...a, [i]: o.value }))}
                  className={`rounded-xl border px-4 py-2.5 text-left text-sm ${answers[i] === o.value ? 'border-indigo-500 bg-indigo-50 font-semibold text-indigo-900' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'} ${FOCUS}`}>
                  {o.label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <Button className="mt-6" disabled={!complete} onClick={() => show(scoreAnswers(Object.values(answers)))}>See my profile</Button>
    </Card>
  );
}
