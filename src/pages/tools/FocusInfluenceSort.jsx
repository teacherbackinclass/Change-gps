import { useState } from 'react';
import { X } from 'lucide-react';
import { useAppState } from '../../AppState.jsx';
import { Button, Card, FOCUS, SavedNote, SectionLabel } from '../../components/ui.jsx';
import { Field, inputCls } from './fields.jsx';
import { snapshotFor, toolPlanItem } from '../../lib/planItems.js';

const BUCKETS = [
  { id: 'CONTROL', label: 'I control', cls: 'border-teal-300 bg-teal-50 text-teal-900' },
  { id: 'INFLUENCE', label: 'I can influence', cls: 'border-sky-300 bg-sky-50 text-sky-900' },
  { id: 'HELP', label: 'I need help with this', cls: 'border-amber-300 bg-amber-50 text-amber-900' },
];
let nextId = 1;
const BUCKET_IDS = BUCKETS.map((b) => b.id);
function itemsFromSnapshot(data) {
  if (!data?.buckets) return [];
  return BUCKET_IDS.flatMap((b) => (Array.isArray(data.buckets[b]) ? data.buckets[b] : []).map((text) => ({ id: nextId++, text: String(text), bucket: b })));
}

export default function FocusInfluenceSort({ topic }) {
  const { state, dispatch } = useAppState();
  const [snap] = useState(() => snapshotFor(state.savedPlan, topic));
  const [items, setItems] = useState(() => itemsFromSnapshot(snap));
  const [draft, setDraft] = useState('');
  const [action, setAction] = useState(() => String(snap?.action ?? ''));
  const [need, setNeed] = useState(() => String(snap?.need ?? ''));
  const [saved, setSaved] = useState(false);
  const allSorted = items.length > 0 && items.every((i) => i.bucket);
  const inBucket = (b) => items.filter((i) => i.bucket === b);
  const canSave = allSorted && action.trim();

  const add = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setItems((xs) => [...xs, { id: nextId++, text: draft.trim(), bucket: null }]);
    setDraft('');
    setSaved(false);
  };
  const sort = (id, bucket) => { setItems((xs) => xs.map((x) => (x.id === id ? { ...x, bucket } : x))); setSaved(false); };

  return (
    <Card>
      <form onSubmit={add} className="flex gap-2">
        <label htmlFor="fis-add" className="sr-only">Add a worry or task</label>
        <input id="fis-add" className={inputCls} placeholder="Add a worry, task or question" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <Button type="submit" variant="secondary">Add</Button>
      </form>
      {items.length === 0 && <p className="mt-3 text-sm text-slate-500">Add everything on your mind, then sort each one.</p>}
      <ul className="mt-4 space-y-3">
        {items.map((it) => (
          <li key={it.id} className="rounded-xl border border-slate-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-slate-900">{it.text}</p>
              <button type="button" aria-label={`Remove ${it.text}`} onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} className={`rounded p-1 text-slate-400 hover:text-rose-600 ${FOCUS}`}>
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={`Sort: ${it.text}`}>
              {BUCKETS.map((b) => (
                <button key={b.id} type="button" aria-pressed={it.bucket === b.id} onClick={() => sort(it.id, b.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${it.bucket === b.id ? b.cls : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'} ${FOCUS}`}>
                  {b.label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {items.length > 0 && (
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {BUCKETS.map((b) => (
            <div key={b.id} className={`rounded-xl border p-3 ${b.cls}`}>
              <p className="text-xs font-bold uppercase tracking-widest">{b.label} ({inBucket(b.id).length})</p>
              <ul className="mt-1 list-disc pl-4 text-sm">{inBucket(b.id).map((i) => <li key={i.id}>{i.text}</li>)}</ul>
            </div>
          ))}
        </div>
      )}
      {allSorted && (
        <div className="mt-5 space-y-4">
          <SectionLabel>Now choose</SectionLabel>
          <Field id="fis-action" label="One action from “I control”" hint={inBucket('CONTROL').length ? undefined : 'Nothing in your control bucket yet. What is the smallest thing you could do?'}>
            <input id="fis-action" className={inputCls} value={action} onChange={(e) => { setAction(e.target.value); setSaved(false); }} />
          </Field>
          <Field id="fis-need" label="One need from “I need help with this”">
            <input id="fis-need" className={inputCls} value={need} onChange={(e) => { setNeed(e.target.value); setSaved(false); }} />
          </Field>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button disabled={!canSave} onClick={() => {
          const steps = [`Action I control: ${action.trim()}`];
          if (need.trim()) steps.push(`Help I need: ${need.trim()}`);
          BUCKETS.forEach((b) => { const xs = inBucket(b.id); if (xs.length) steps.push(`${b.label}: ${xs.map((x) => x.text).join('; ')}`); });
          const buckets = Object.fromEntries(BUCKETS.map((b) => [b.id, inBucket(b.id).map((x) => x.text)]));
          dispatch({ type: 'SAVE_PLAN_ITEM', item: toolPlanItem(topic, { title: action.trim(), why: 'Put energy where it moves something.', steps, data: { action: action.trim(), need: need.trim(), buckets } }) });
          setSaved(true);
        }}>Save to Plan</Button>
        {!canSave && <span className="text-xs text-slate-500">Sort every item and name one action to save.</span>}
        <SavedNote show={saved} />
      </div>
    </Card>
  );
}
