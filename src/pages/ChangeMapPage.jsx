import { useEffect, useRef, useState } from 'react';
import { useAppState } from '../AppState.jsx';
import { STAGES, adoptionCurveY, buildCurvePath, curveY, positionFromZone, stageFromPosition } from '../lib/changeCurve.js';
import { MAP_GUIDANCE } from '../data/mapGuidance.js';
import { Button, Card, FOCUS, PageHeader, SavedNote, SectionLabel } from '../components/ui.jsx';

const W = 800;
const H = 280;
const VIEWS = [
  { id: 'NORMAL', label: 'Normal' },
  { id: 'ADOPTION', label: 'Adoption' },
  { id: 'TRUTH', label: 'Truth' },
];
const sideEffectY = (x) => curveY(Math.min(1, Math.max(0, x - 0.15)), 80, 120);
const opportunityY = (x) => curveY(Math.min(1, Math.max(0, x + 0.2)), 70, 100);
const TRUTH_CURVES = [
  { fn: curveY, cls: 'stroke-indigo-500', label: 'Primary change' },
  { fn: sideEffectY, cls: 'stroke-sky-500', label: 'Side effect or dependency' },
  { fn: opportunityY, cls: 'stroke-teal-500', label: 'New opportunity emerging' },
];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const ANNOUNCE_DELAY_MS = 600;

// Announce the stage only after movement settles, and only if it changed, so
// fast arrow-key presses or drags do not flood screen readers. The slider's
// own aria-valuetext still gives instant per-key feedback.
function useSettledAnnouncement(stageLabel, delay = ANNOUNCE_DELAY_MS) {
  const [message, setMessage] = useState('');
  const last = useRef(stageLabel);
  useEffect(() => {
    if (stageLabel === last.current) return undefined;
    const t = setTimeout(() => {
      last.current = stageLabel;
      setMessage(`Now at ${stageLabel}. Guidance updated below.`);
    }, delay);
    return () => clearTimeout(t);
  }, [stageLabel, delay]);
  return message;
}

export default function ChangeMapPage() {
  const { state, dispatch } = useAppState();
  const zone = state.currentDiagnosis?.coach.where_you_likely_are.zones_of_change;
  const [x, setX] = useState(() => positionFromZone(zone));
  const [view, setView] = useState('NORMAL');
  const [saved, setSaved] = useState(false);
  const [focused, setFocused] = useState(false);
  const svgRef = useRef(null);
  const dragging = useRef(false);

  useEffect(() => { setX(positionFromZone(zone)); }, [state.currentDiagnosis, zone]);

  const fn = view === 'ADOPTION' ? adoptionCurveY : curveY;
  const stage = stageFromPosition(x);
  const g = MAP_GUIDANCE[stage.id][state.role];
  const announcement = useSettledAnnouncement(`${stage.label}, ${stage.verb}`);

  const xFromEvent = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    return clamp01((e.clientX - rect.left) / rect.width);
  };
  const onPointerDown = (e) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setX(xFromEvent(e));
    setSaved(false);
  };
  const onPointerMove = (e) => { if (dragging.current) setX(xFromEvent(e)); };
  const onPointerUp = (e) => {
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const onKeyDown = (e) => {
    const delta = { ArrowLeft: -0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowUp: 0.05 }[e.key];
    if (e.key === 'Home') { e.preventDefault(); setX(0); return; }
    if (e.key === 'End') { e.preventDefault(); setX(1); return; }
    if (delta !== undefined) { e.preventDefault(); setX((v) => clamp01(Math.round((v + delta) * 100) / 100)); setSaved(false); }
  };

  const save = () => {
    dispatch({
      type: 'SAVE_PLAN_ITEM',
      item: { key: 'map:stage', source: 'Change Map', title: `${stage.label}: ${stage.verb}`, why: g.helps, steps: [g.move, ...g.supports.map((s) => `Use: ${s}`)] },
    });
    setSaved(true);
  };

  const mx = x * W;
  const my = fn(x);

  return (
    <div className="max-w-5xl">
      <PageHeader title="Change Map" subtitle="Drag the marker, or use the arrow keys, to where you are on the curve.">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Curve view">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold ${view === v.id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'} ${FOCUS}`}>
              {v.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <Card className="p-3 sm:p-5">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none" role="group" aria-label="Change curve"
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          {STAGES.map((s, i) => (
            <g key={s.id}>
              {i > 0 && <line x1={s.min * W} x2={s.min * W} y1={40} y2={H - 10} className="stroke-slate-200" strokeDasharray="2 4" />}
              <text x={((s.min + s.max) / 2) * W} y={28} textAnchor="middle" className={`text-[13px] font-semibold ${s.id === stage.id ? 'fill-indigo-700' : 'fill-slate-500'}`}>{s.label}</text>
            </g>
          ))}
          {view === 'TRUTH' ? (
            TRUTH_CURVES.map((c) => <polyline key={c.label} points={buildCurvePath(c.fn, W)} fill="none" strokeWidth={3} strokeDasharray="8 6" className={c.cls} />)
          ) : (
            <polyline points={buildCurvePath(fn, W)} fill="none" strokeWidth={3} strokeDasharray="8 6" className={view === 'ADOPTION' ? 'stroke-violet-500' : 'stroke-indigo-500'} />
          )}
          <g
            role="slider"
            tabIndex={0}
            aria-label="Your position on the change curve"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(x * 100)}
            aria-valuetext={`${stage.label}, ${Math.round(x * 100)}%`}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className="cursor-grab outline-none"
          >
            <circle cx={mx} cy={my} r={20} className={focused ? 'fill-indigo-100 stroke-indigo-500' : 'fill-indigo-100 stroke-transparent'} strokeWidth={3} />
            <circle cx={mx} cy={my} r={10} className="fill-indigo-600 stroke-white" strokeWidth={3} />
          </g>
        </svg>
        {view === 'TRUTH' && (
          <ul className="mt-3 flex flex-wrap gap-4 text-xs text-slate-700">
            {TRUTH_CURVES.map((c) => (
              <li key={c.label} className="flex items-center gap-2">
                <svg width="24" height="6" aria-hidden="true"><line x1="0" y1="3" x2="24" y2="3" strokeWidth="3" strokeDasharray="5 3" className={c.cls} /></svg>
                {c.label}
              </li>
            ))}
          </ul>
        )}
        {view === 'ADOPTION' && <p className="mt-3 text-xs text-slate-600">Real adoption is bumpy. Dips are normal, not failure.</p>}
      </Card>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</div>
      <Card className="mt-5">
        <SectionLabel>You are here</SectionLabel>
        <h2 className="mt-1 text-xl font-bold text-slate-900">{stage.label} <span className="text-indigo-600">· {stage.verb}</span></h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div><SectionLabel>What helps most</SectionLabel><p className="mt-1 text-sm text-slate-700">{g.helps}</p></div>
          <div><SectionLabel>Recommended move</SectionLabel><p className="mt-1 text-sm text-slate-700">{g.move}</p></div>
          <div><SectionLabel>Supports</SectionLabel><ul className="mt-1 list-disc pl-5 text-sm text-slate-700">{g.supports.map((s) => <li key={s}>{s}</li>)}</ul></div>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <Button onClick={save}>Save to Plan</Button>
          <SavedNote show={saved} />
        </div>
      </Card>
    </div>
  );
}
