import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../AppState.jsx';
import { MOVES, moveToPlanItem } from '../data/moves.js';
import { BARRIER_LABELS, ROLE_LABELS, label } from '../lib/labels.js';
import { Badge, Button, Card, FOCUS, LinkButton, PageHeader, RouteHintBanner, SavedNote, SectionLabel } from '../components/ui.jsx';

export default function DoNextPage() {
  const { state, dispatch } = useAppState();
  const d = state.currentDiagnosis;
  const barrier = d?.input_echo.signals.barrier_tag ?? state.signals.barrier_tag ?? 'AWARENESS';
  const hint = d?._internal.final_route_hint ?? 'NORMAL';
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
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-indigo-100 text-indigo-800">Barrier: {label(BARRIER_LABELS, barrier)}</Badge>
          <Badge>{move.minutes} min</Badge>
        </div>
        <h2 className="mt-3 text-xl font-bold text-slate-900">{move.title}</h2>
        <p className="mt-2 text-sm text-slate-700">{move.why}</p>
        <SectionLabel className="mt-5">Steps</SectionLabel>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          {move.steps.map((s) => <li key={s}>{s}</li>)}
        </ol>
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
