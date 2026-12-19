import { X } from 'lucide-react';
import { useAppState } from '../AppState.jsx';
import { getPlanTheme } from '../lib/planUtils.js';
import { BARRIER_LABELS, BRIDGES_LABELS, ZONE_LABELS, ROUTE_LABELS, ROLE_LABELS, label } from '../lib/labels.js';
import { Button, Card, FOCUS, LinkButton, PageHeader, SectionLabel } from '../components/ui.jsx';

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

  const exportJson = () => {
    const payload = { plan_id: state.planId, role: state.role, exported_at: new Date().toISOString(), diagnosis: d, items };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `change-gps-plan-${state.planId.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const rows = d ? [
    ['Barrier', d.coach.where_you_likely_are.adkar_barrier === 'UNKNOWN'
      ? `No single barrier (lowest: ${label(BARRIER_LABELS, d.input_echo.signals.barrier_tag)})`
      : label(BARRIER_LABELS, d.coach.where_you_likely_are.adkar_barrier)],
    ['Bridges phase', label(BRIDGES_LABELS, d.coach.where_you_likely_are.bridges_phase)],
    ['Zone', label(ZONE_LABELS, d.coach.where_you_likely_are.zones_of_change)],
    ['Capacity signal', capacitySignal(d)],
  ] : [];

  return (
    <div className="max-w-3xl">
      <PageHeader title="Plan Builder" subtitle={`Plan ${state.planId.slice(0, 8)} · ${ROLE_LABELS[state.role]}`}>
        <div className="no-print flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => window.print()}>Export PDF</Button>
          <Button variant="secondary" onClick={exportJson}>Export JSON</Button>
          <Button variant="danger" disabled={!items.length} onClick={() => dispatch({ type: 'RESET_PLAN' })}>Clear plan</Button>
        </div>
      </PageHeader>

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

      <SectionLabel as="h2" className="mb-3 mt-8">Saved items ({items.length})</SectionLabel>
      {items.length === 0 ? (
        <Card><p className="text-sm text-slate-700">Nothing saved yet. Use “Add to Plan” or “Save to Plan” anywhere in the app.</p></Card>
      ) : (
        <ul className="space-y-4">
          {items.map((it) => (
            <li key={it.key}>
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${theme.badge}`}>{it.source}</span>
                    <h3 className="mt-2 font-bold text-slate-900">{it.title}</h3>
                  </div>
                  <button type="button" aria-label={`Remove ${it.title}`} onClick={() => dispatch({ type: 'REMOVE_PLAN_ITEM', key: it.key })}
                    className={`no-print rounded p-1 text-slate-400 hover:text-rose-600 ${FOCUS}`}><X className="h-4 w-4" aria-hidden="true" /></button>
                </div>
                {it.why && <p className="mt-1 text-sm text-slate-700">{it.why}</p>}
                {it.steps?.length > 0 && <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-slate-700">{it.steps.map((s, i) => <li key={i}>{s}</li>)}</ul>}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className={`mt-8 rounded-2xl border p-5 text-sm italic print-card ${theme.border} ${theme.bg} ${theme.text}`}>
        What is one thing you will do differently this week because of what you've worked through here?
      </p>

      <Card className="no-print mt-8">
        <SectionLabel>Save on this device</SectionLabel>
        <p className="mt-1 text-sm text-slate-700">Off by default. When on, your plan and diagnosis are kept in this browser only. Turning it off erases them.</p>
        <Button className="mt-3" variant={state.hasProfile ? 'secondary' : 'primary'} aria-pressed={state.hasProfile}
          onClick={() => dispatch({ type: 'SET_PROFILE_ENABLED', enabled: !state.hasProfile })}>
          {state.hasProfile ? 'Saving on: turn off and erase' : 'Turn on saving'}
        </Button>
      </Card>
    </div>
  );
}
