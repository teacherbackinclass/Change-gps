import { useState } from 'react';
import { useAppState } from '../../AppState.jsx';
import { Button, Card, SavedNote } from '../../components/ui.jsx';
import { Field, inputCls } from './fields.jsx';

export default function NextStepBuilder() {
  const { dispatch } = useAppState();
  const [action, setAction] = useState('');
  const [date, setDate] = useState('');
  const [signal, setSignal] = useState('');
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
          dispatch({ type: 'SAVE_PLAN_ITEM', item: { key: 'tool:next-step', source: 'Tool · Next Step', title: action.trim(), why: `Success looks like: ${signal.trim()}`, steps: [`Do it: ${action.trim()}`, `Check in on ${date}`, `Look for: ${signal.trim()}`] } });
          setSaved(true);
        }}>Save to Plan</Button>
        {!ready && <span className="text-xs text-slate-500">All three fields are needed to save.</span>}
        <SavedNote show={saved} />
      </div>
    </Card>
  );
}
