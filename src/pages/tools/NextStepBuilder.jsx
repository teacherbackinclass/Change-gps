import { useState } from 'react';
import { useAppState } from '../../AppState.jsx';
import { Button, Card, SavedNote } from '../../components/ui.jsx';
import { Field, inputCls } from './fields.jsx';
import { snapshotFor, toolPlanItem } from '../../lib/planItems.js';

export default function NextStepBuilder({ topic }) {
  const { state, dispatch } = useAppState();
  const [snap] = useState(() => snapshotFor(state.savedPlan, topic));
  const [action, setAction] = useState(() => String(snap?.action ?? ''));
  const [date, setDate] = useState(() => (/^\d{4}-\d{2}-\d{2}$/.test(snap?.check_in_date ?? '') ? snap.check_in_date : ''));
  const [signal, setSignal] = useState(() => String(snap?.success_signal ?? ''));
  const [saved, setSaved] = useState(false);
  const ready = action.trim() && date && signal.trim();
  const touch = (fn) => (e) => { fn(e.target.value); setSaved(false); };

  return (
    <Card>
      <div className="space-y-4">
        <Field id="nsb-action" label="My next action" hint="Small enough to do this week.">
          <textarea id="nsb-action" aria-describedby="nsb-action-hint" rows={2} className={inputCls} value={action} onChange={touch(setAction)} required />
        </Field>
        <Field id="nsb-date" label="Check-in date">
          <input id="nsb-date" type="date" className={inputCls} value={date} onChange={touch(setDate)} required />
        </Field>
        <Field id="nsb-signal" label="Success signal" hint="How will you know it worked?">
          <input id="nsb-signal" aria-describedby="nsb-signal-hint" className={inputCls} value={signal} onChange={touch(setSignal)} required />
        </Field>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Button disabled={!ready} onClick={() => {
          dispatch({ type: 'SAVE_PLAN_ITEM', item: toolPlanItem(topic, { title: action.trim(), why: `Success looks like: ${signal.trim()}`, steps: [`Do it: ${action.trim()}`, `Check in on ${date}`, `Look for: ${signal.trim()}`],
            data: { action: action.trim(), check_in_date: date, success_signal: signal.trim() } }) });
          setSaved(true);
        }}>Save to Plan</Button>
        {!ready && <span className="text-xs text-slate-500">All three fields are needed to save.</span>}
        <SavedNote show={saved} />
      </div>
    </Card>
  );
}
