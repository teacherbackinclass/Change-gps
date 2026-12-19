import { useEffect, useState } from 'react';
import { useAppState } from '../AppState.jsx';
import { Button, Card, LinkButton, PageHeader, SectionLabel } from '../components/ui.jsx';

const PHASES = [
  { label: 'Inhale', scale: 1.18 },
  { label: 'Hold', scale: 1.0, hold: true },
  { label: 'Exhale', scale: 0.88 },
  { label: 'Hold', scale: 1.0, hold: true },
];
const PHASE_SECONDS = 4;

export default function RegulatePage() {
  const { state } = useAppState();
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState(0);
  const [count, setCount] = useState(PHASE_SECONDS);
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => {
      setCount((c) => {
        if (c > 1) return c - 1;
        setPhase((p) => {
          const n = (p + 1) % PHASES.length;
          if (n === 0) setCycles((k) => k + 1);
          return n;
        });
        return PHASE_SECONDS;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running]);

  const current = PHASES[phase];
  // Inhale 1.18, exhale 0.88, hold 1.0. Static when reduce motion is on.
  const scale = state.reduceMotion || !running ? 1 : current.hold ? 1.0 : current.scale;

  return (
    <div className="max-w-2xl">
      <PageHeader title="Regulate" subtitle="Box breathing: four counts in, hold, out, hold. Two minutes is enough." />
      <Card className="flex flex-col items-center py-10">
        <div className="relative flex h-64 w-64 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute h-44 w-44 rounded-full bg-gradient-to-br from-teal-200 via-sky-200 to-violet-200 shadow-inner"
            style={{ transform: `scale(${scale})`, transition: state.reduceMotion ? 'none' : `transform ${PHASE_SECONDS}s ease-in-out` }}
          />
          <div className="relative text-center">
            <p className="text-2xl font-bold text-slate-900" aria-live="polite">{running ? current.label : 'Ready'}</p>
            {running && <p className="text-sm text-slate-600" aria-hidden="true">{count}</p>}
          </div>
        </div>
        <Button className="mt-6 min-w-[8rem]" aria-pressed={running} onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : cycles || phase ? 'Resume' : 'Start'}
        </Button>
        <p className="mt-3 text-xs text-slate-500">Cycles completed: {cycles}</p>
        {state.reduceMotion && <p className="mt-1 text-xs text-slate-500">Reduce motion is on, so the orb stays still. Follow the label.</p>}
      </Card>
      <Card className="mt-5">
        <SectionLabel>When you feel steadier</SectionLabel>
        <p className="mt-1 text-sm text-slate-700">Pick one small thing you control today.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <LinkButton to="/tools/focus-influence-sort">Focus & Influence Sort</LinkButton>
          <LinkButton to="/do-next" variant="ghost">Back to my next move</LinkButton>
        </div>
      </Card>
    </div>
  );
}
