import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useAppState } from '../../AppState.jsx';
import { Button, Card, FOCUS, SavedNote } from '../../components/ui.jsx';
import { inputCls } from './fields.jsx';
import { snapshotFor, toolPlanItem } from '../../lib/planItems.js';

export const CADENCE_MAP = {
  'HIGH|CHAMPION': 'Weekly: partner closely and give them a visible role.',
  'HIGH|NEUTRAL': 'Weekly: one-to-one to understand what would win them over.',
  'HIGH|RESISTANT': 'Twice weekly: listen first, address concerns directly, involve them.',
  'MED|CHAMPION': 'Fortnightly: keep informed and ask them to share wins.',
  'MED|NEUTRAL': 'Fortnightly: regular updates and an open door for questions.',
  'MED|RESISTANT': 'Weekly: check in on concerns and look for a quick win.',
  'LOW|CHAMPION': 'Monthly: thank them and keep them in the loop.',
  'LOW|NEUTRAL': 'Monthly: general updates are enough.',
  'LOW|RESISTANT': 'Fortnightly: light-touch check-ins so concerns do not spread.',
};

const LEVELS = ['HIGH', 'MED', 'LOW'];
const SUPPORT = ['CHAMPION', 'NEUTRAL', 'RESISTANT'];
let nextId = 1;
const blank = () => ({ id: nextId++, name: '', access: '', influence: 'MED', impact: 'MED', support: 'NEUTRAL' });
const pick = (v, allowed, dflt) => (allowed.includes(v) ? v : dflt);
function rowsFromSnapshot(data) {
  const rows = Array.isArray(data?.stakeholders) ? data.stakeholders : [];
  return rows.map((r) => ({ id: nextId++, name: String(r.name ?? ''), access: String(r.access ?? ''), influence: pick(r.influence, LEVELS, 'MED'), impact: pick(r.impact, LEVELS, 'MED'), support: pick(r.support, SUPPORT, 'NEUTRAL') }));
}

function Select({ id, label, value, options, onChange }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-600">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} mt-0.5`}>
        {options.map((o) => <option key={o} value={o}>{o.charAt(0) + o.slice(1).toLowerCase()}</option>)}
      </select>
    </div>
  );
}

export default function StakeholderMap({ topic }) {
  const { state, dispatch } = useAppState();
  const [rows, setRows] = useState(() => { const r = rowsFromSnapshot(snapshotFor(state.savedPlan, topic)); return r.length ? r : [blank()]; });
  const [saved, setSaved] = useState(false);
  const update = (id, patch) => { setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r))); setSaved(false); };
  const named = rows.filter((r) => r.name.trim());

  return (
    <Card>
      <ul className="space-y-4">
        {rows.map((r, i) => (
          <li key={r.id} className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Stakeholder {i + 1}</p>
              {rows.length > 1 && (
                <button type="button" aria-label={`Remove stakeholder ${i + 1}`} onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}
                  className={`rounded p-1 text-slate-400 hover:text-rose-600 ${FOCUS}`}><X className="h-4 w-4" aria-hidden="true" /></button>
              )}
            </div>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`sm-name-${r.id}`} className="block text-xs font-semibold text-slate-600">Name / role</label>
                <input id={`sm-name-${r.id}`} className={`${inputCls} mt-0.5`} value={r.name} onChange={(e) => update(r.id, { name: e.target.value })} />
              </div>
              <div>
                <label htmlFor={`sm-access-${r.id}`} className="block text-xs font-semibold text-slate-600">Access (how you reach them)</label>
                <input id={`sm-access-${r.id}`} className={`${inputCls} mt-0.5`} value={r.access} onChange={(e) => update(r.id, { access: e.target.value })} />
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Select id={`sm-inf-${r.id}`} label="Influence" value={r.influence} options={LEVELS} onChange={(v) => update(r.id, { influence: v })} />
              <Select id={`sm-imp-${r.id}`} label="Impact on them" value={r.impact} options={LEVELS} onChange={(v) => update(r.id, { impact: v })} />
              <Select id={`sm-sup-${r.id}`} label="Support" value={r.support} options={SUPPORT} onChange={(v) => update(r.id, { support: v })} />
            </div>
            <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900" aria-live="polite">
              <span className="font-semibold">Suggested cadence: </span>{CADENCE_MAP[`${r.influence}|${r.support}`]}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => setRows((rs) => [...rs, blank()])}><Plus className="h-4 w-4" aria-hidden="true" />Add stakeholder</Button>
        <Button disabled={!named.length} onClick={() => {
          dispatch({ type: 'SAVE_PLAN_ITEM', item: toolPlanItem(topic, { title: `Stakeholder map (${named.length})`, why: 'Engage people according to their influence and support.',
            steps: named.map((r) => `${r.name.trim()} (influence ${r.influence}, impact ${r.impact}, ${r.support.toLowerCase()}${r.access.trim() ? `, via ${r.access.trim()}` : ''}): ${CADENCE_MAP[`${r.influence}|${r.support}`]}`),
            data: { stakeholders: named.map((r) => ({ name: r.name.trim(), access: r.access.trim(), influence: r.influence, impact: r.impact, support: r.support, cadence: CADENCE_MAP[`${r.influence}|${r.support}`] })) } }) });
          setSaved(true);
        }}>Save to Plan</Button>
        <SavedNote show={saved} />
      </div>
    </Card>
  );
}
