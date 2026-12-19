import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../AppState.jsx';
import { MOVES, moveToPlanItem } from '../data/moves.js';
import { BARRIER_LABELS, ROLE_LABELS, label } from '../lib/labels.js';
import { doNextFraming } from '../lib/doNextFraming.js';
import { Badge, Button, Card, FOCUS, LinkButton, PageHeader, RouteHintBanner, SavedNote, SectionLabel } from '../components/ui.jsx';

export default function DoNextPage() {
  const { state, dispatch } = useAppState();
  const d = state.currentDiagnosis;
  const framing = doNextFraming(d, state.signals.barrier_tag);
  const { barrierTag: barrier, hint } = framing;
  const move = MOVES[barrier] ?? MOVES.AWARENESS;
  const key = `move:${barrier}`;
  const saved = !!state.savedPlan[key];
  const [justSaved, setJustSaved] = useState(false);

  const add = () => {
    dispatch({ type: 'SAVE_PLAN_ITEM', item: moveToPlanItem(barrier, state.role) });
    setJustSaved(true);
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Next Best Move" subtitle="One move, matched to where the change is stuck." />
      {!d && (
        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          No diagnosis yet, so this shows the starting move. <Link to="/diagnose" className={`font-semibold text-indigo-700 underline ${FOCUS}`}>Run a Quick Check</Link> for a move that fits you.
        </div>
      )}
      <RouteHintBanner hint={hint} />
      {framing.body && (
        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700" data-testid="do-next-framing">
          {framing.title && <p className="font-bold text-slate-900">{framing.title}</p>}
          <p className={framing.title ? 'mt-1' : ''}>{framing.body}</p>
        </div>
      )}
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-indigo-100 text-indigo-800">{framing.badgePrefix}: {label(BARRIER_LABELS, barrier)}</Badge>
          <Badge>{move.minutes} min</Badge>
          {framing.moveIsOptional && <Badge className="bg-rose-100 text-rose-800">After you regulate</Badge>}
        </div>
        <h2 className="mt-3 text-xl font-bold text-slate-900">{move.title}</h2>
        <p className="mt-2 text-sm text-slate-700">{move.why}</p>
        <SectionLabel className="mt-5">{framing.stepsToShow === 'FIRST' ? 'Your one step' : 'Steps'}</SectionLabel>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          {(framing.stepsToShow === 'FIRST' ? move.steps.slice(0, 1) : move.steps).map((s) => <li key={s}>{s}</li>)}
        </ol>
        {framing.stepsToShow === 'FIRST' && move.steps.length > 1 && (
          <details className="mt-2 text-sm text-slate-600">
            <summary className={`cursor-pointer font-semibold ${FOCUS}`}>The rest of this move, for later</summary>
            <ol start={2} className="mt-1 list-decimal space-y-1 pl-5">{move.steps.slice(1).map((s) => <li key={s}>{s}</li>)}</ol>
          </details>
        )}
        <div className="mt-5 rounded-xl bg-slate-50 p-4" aria-live="polite">
          <SectionLabel>For you as {ROLE_LABELS[state.role]}</SectionLabel>
          <p className="mt-1 text-sm text-slate-700">{move.role_framing[state.role]}</p>
        </div>
        {hint === 'MICRO_MOVE_ONLY' && <p className="mt-4 text-sm text-amber-800">Keep it small: do just the first step this week.</p>}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button onClick={add}>{saved ? 'Update in Plan' : 'Add to Plan'}</Button>
          <LinkButton to="/plan">View Plan</LinkButton>
          <LinkButton to="/map" variant="ghost">See on Map</LinkButton>
        </div>
        <div className="mt-2"><SavedNote show={justSaved} /></div>
      </Card>
    </div>
  );
}
