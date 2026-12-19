import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useAppState } from '../AppState.jsx';
import { getPlanTheme } from '../lib/planUtils.js';
import { parsePlanImport } from '../lib/planItems.js';
import { PERSONAS, READINESS, readinessBand } from '../data/personas.js';
import { checkInDate, checkInIcs, checkInStatus, formatDate, planProgress } from '../lib/planProgress.js';
import ShareSummary from '../components/ShareSummary.jsx';
import SnapshotView, { hasRichView } from '../components/SnapshotView.jsx';
import { BARRIER_LABELS, BRIDGES_LABELS, ZONE_LABELS, ROUTE_LABELS, ROLE_LABELS, label } from '../lib/labels.js';
import { Button, Card, FOCUS, LinkButton, PageHeader, SectionLabel } from '../components/ui.jsx';

const CHECK_IN_STYLES = {
  OVERDUE: ['bg-rose-100 text-rose-800', 'Check-in overdue'],
  TODAY: ['bg-amber-100 text-amber-900', 'Check in today'],
  SOON: ['bg-amber-50 text-amber-900', 'Check in soon'],
  LATER: ['bg-slate-100 text-slate-700', 'Check in'],
  DONE: ['bg-teal-50 text-teal-800', 'Checked in'],
};

function downloadFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function CheckIn({ item }) {
  const date = checkInDate(item);
  const status = checkInStatus(item);
  if (!date) return null;
  const [cls, text] = CHECK_IN_STYLES[status];
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`} data-testid="check-in">{text}: {formatDate(date)}</span>
      {!item.done && (
        <button type="button" onClick={() => downloadFile(`check-in-${date}.ics`, checkInIcs(item), 'text/calendar')}
          className={`no-print text-sm font-semibold text-indigo-700 underline ${FOCUS}`}>
          Add to calendar
        </button>
      )}
    </div>
  );
}

function capacitySignal(d) {
  const hint = d._internal.final_route_hint;
  const load = d._internal.load_score_0_4;
  return `${label(ROUTE_LABELS, hint)}${typeof load === 'number' ? ` (load ${load.toFixed(1)}/4)` : ''}`;
}

export default function PlanPage() {
  const { state, dispatch } = useAppState();
  const theme = getPlanTheme(state.planId);
  const d = state.currentDiagnosis;
  const items = Object.values(state.savedPlan).sort((a, b) => (b.saved_at ?? '').localeCompare(a.saved_at ?? ''));
  const fileInput = useRef(null);
  const itemsHeading = useRef(null);
  const [importNote, setImportNote] = useState('');
  const [undo, setUndo] = useState(null); // { message, savedPlan, planId }
  const [confirmErase, setConfirmErase] = useState(false);
  const undoButton = useRef(null);
  const progress = planProgress(state.savedPlan);

  const onImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const { items: imported, diagnosis, reflection, skipped, error } = parsePlanImport(await file.text());
    if (error) { setImportNote(error); return; }
    setUndo(null);
    dispatch({ type: 'IMPORT_PLAN', items: imported, diagnosis, reflection });
    const parts = [`Imported ${imported.length} item${imported.length === 1 ? '' : 's'}.`];
    if (skipped) parts.push(`Skipped ${skipped} that could not be read.`);
    if (diagnosis && !d) parts.push('Diagnosis restored.');
    setImportNote(parts.join(' '));
  };

  // Removing an item deletes the button that had focus; move focus to the
  // list heading so keyboard users keep their place.
  // Both are undoable: keep the plan as it was and offer it back. Focus moves
  // to the Undo button so keyboard users can reach it straight away.
  const withUndo = (message, act) => {
    setUndo({ message, savedPlan: state.savedPlan, planId: state.planId });
    act();
  };
  useEffect(() => { if (undo) (undoButton.current ?? itemsHeading.current)?.focus(); }, [undo]);
  const remove = (it) => withUndo(`Removed “${it.title}”.`, () => dispatch({ type: 'REMOVE_PLAN_ITEM', key: it.key }));
  const clear = () => withUndo(`Cleared ${items.length} item${items.length === 1 ? '' : 's'}.`, () => dispatch({ type: 'RESET_PLAN' }));
  const restore = () => {
    dispatch({ type: 'RESTORE_PLAN', savedPlan: undo.savedPlan, planId: undo.planId });
    setUndo(null);
    itemsHeading.current?.focus();
  };

  const exportJson = () => {
    const payload = { format: 'change-gps-plan', format_version: 1, plan_id: state.planId, role: state.role, exported_at: new Date().toISOString(), diagnosis: d, items, reflection: state.reflection ?? '' };
    downloadFile(`change-gps-plan-${state.planId.slice(0, 8)}.json`, JSON.stringify(payload, null, 2), 'application/json');
  };

  const rows = d ? [
    ['Barrier', d.coach.where_you_likely_are.adkar_barrier === 'UNKNOWN'
      ? `No single barrier (lowest: ${label(BARRIER_LABELS, d.input_echo.signals.barrier_tag)})`
      : label(BARRIER_LABELS, d.coach.where_you_likely_are.adkar_barrier)],
    ['Bridges phase', label(BRIDGES_LABELS, d.coach.where_you_likely_are.bridges_phase)],
    ['Zone', label(ZONE_LABELS, d.coach.where_you_likely_are.zones_of_change)],
    ['Capacity signal', capacitySignal(d)],
    ...(PERSONAS[d._internal.persona_label] ? [['Response style', PERSONAS[d._internal.persona_label].label]] : []),
    ...(readinessBand(d._internal.pod_mean_0_4) ? [['Readiness to act', READINESS[readinessBand(d._internal.pod_mean_0_4)].label]] : []),
  ] : [];

  return (
    <div className="max-w-3xl">
      <PageHeader title="Plan Builder" subtitle={`Plan ${state.planId.slice(0, 8)} · ${ROLE_LABELS[state.role]}`}>
        <div className="no-print flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => window.print()}>Export PDF</Button>
          <Button variant="secondary" onClick={exportJson}>Export JSON</Button>
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>Import JSON</Button>
          <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onImport} />
          <Button variant="danger" disabled={!items.length} onClick={clear}>Clear plan</Button>
        </div>
      </PageHeader>
      <p className="no-print -mt-3 mb-4 text-sm text-teal-700" role="status">{importNote}</p>

      <section className={`print-card rounded-2xl border p-5 ${theme.bg} ${theme.border}`}>
        <SectionLabel>Diagnosis summary</SectionLabel>
        {d ? (
          <dl className="mt-3 divide-y divide-white/70">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2 text-sm">
                <dt className="font-semibold text-slate-700">{k}</dt>
                <dd className={`text-right font-bold ${theme.text}`}>{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-2 text-sm text-slate-700">No diagnosis yet. <LinkButton to="/diagnose" variant="ghost" className="px-1 py-0 underline">Run one</LinkButton></p>
        )}
      </section>

      <h2 ref={itemsHeading} tabIndex={-1} className="mb-3 mt-8 text-xs font-bold uppercase tracking-widest text-slate-400 focus:outline-none">
        Saved items ({items.length}){progress.total > 0 && <span className="normal-case tracking-normal"> · {progress.done} of {progress.total} done</span>}
      </h2>
      <div role="status" className="no-print">
        {undo && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-300 bg-slate-800 px-4 py-2 text-sm text-white">
            <span>{undo.message}</span>
            <span className="flex gap-1">
              <button ref={undoButton} type="button" onClick={restore} className={`rounded px-2 py-1 font-semibold text-indigo-200 underline hover:text-white ${FOCUS}`}>Undo</button>
              <button type="button" aria-label="Dismiss" onClick={() => setUndo(null)} className={`rounded p-1 text-slate-300 hover:text-white ${FOCUS}`}><X className="h-4 w-4" aria-hidden="true" /></button>
            </span>
          </div>
        )}
      </div>
      {items.length === 0 ? (
        <Card><p className="text-sm text-slate-700">Nothing saved yet. Use “Add to Plan” or “Save to Plan” anywhere in the app.</p></Card>
      ) : (
        <ul className="space-y-4">
          {items.map((it) => (
            <li key={it.key}>
              <Card className={it.done ? 'opacity-80' : ''}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input id={`done-${it.key}`} type="checkbox" checked={!!it.done} onChange={() => dispatch({ type: 'TOGGLE_PLAN_ITEM_DONE', key: it.key })}
                      className={`no-print mt-1 h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-teal-600 ${FOCUS}`}
                      aria-label={`Mark “${it.title}” done`} />
                    <div>
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${theme.badge}`}>{it.source}</span>
                      {it.done && <span className="ml-2 inline-flex rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800">Done</span>}
                      <h3 className={`mt-2 font-bold ${it.done ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{it.title}</h3>
                    </div>
                  </div>
                  <button type="button" aria-label={`Remove ${it.title}`} onClick={() => remove(it)}
                    className={`no-print rounded p-1 text-slate-400 hover:text-rose-600 ${FOCUS}`}><X className="h-4 w-4" aria-hidden="true" /></button>
                </div>
                {it.why && <p className="mt-1 text-sm text-slate-700">{it.why}</p>}
                {!hasRichView(it) && it.steps?.length > 0 && <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-slate-700">{it.steps.map((s, i) => <li key={i}>{s}</li>)}</ul>}
                <CheckIn item={it} />
                <SnapshotView item={it} />
              </Card>
            </li>
          ))}
        </ul>
      )}

      <section className={`mt-8 rounded-2xl border p-5 text-sm print-card ${theme.border} ${theme.bg}`}>
        <p id="reflection-q" className={`italic ${theme.text}`}>
          What is one thing you will do differently this week because of what you've worked through here?
        </p>
        <textarea id="reflection" aria-labelledby="reflection-q" rows={3} maxLength={2000} value={state.reflection ?? ''}
          onChange={(e) => dispatch({ type: 'SET_REFLECTION', text: e.target.value })}
          placeholder="Write your answer here. It's included when you export or print your plan."
          className={`no-print mt-3 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-800 ${FOCUS}`} />
        {state.reflection?.trim() && <p className="print-only mt-2 whitespace-pre-wrap text-slate-800" data-testid="reflection-print">{state.reflection}</p>}
      </section>

      <ShareSummary />

      <Card className="no-print mt-8">
        <SectionLabel>Save on this device</SectionLabel>
        <p className="mt-1 text-sm text-slate-700">Off by default. When on, your plan and diagnosis are kept in this browser only. Turning it off erases them.</p>
        {!state.hasProfile && (
          <Button className="mt-3" aria-pressed={false} onClick={() => dispatch({ type: 'SET_PROFILE_ENABLED', enabled: true })}>Turn on saving</Button>
        )}
        {state.hasProfile && !confirmErase && (
          <Button className="mt-3" variant="secondary" aria-pressed onClick={() => setConfirmErase(true)}>Saving on: turn off and erase</Button>
        )}
        {state.hasProfile && confirmErase && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900" role="alert">
            <p className="font-semibold">Erase everything on this device?</p>
            <p className="mt-1">This deletes your plan ({items.length} item{items.length === 1 ? '' : 's'}), your diagnosis and your diagnosis history. It can't be undone. Export JSON first if you want a copy.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="danger" onClick={() => { setConfirmErase(false); setUndo(null); dispatch({ type: 'SET_PROFILE_ENABLED', enabled: false }); }}>Yes, erase and turn off</Button>
              <Button variant="secondary" autoFocus onClick={() => setConfirmErase(false)}>Cancel</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
