import { useState } from 'react';
import { useAppState } from '../../AppState.jsx';
import { Button, Card, SavedNote } from '../../components/ui.jsx';
import CopyButton from '../../components/CopyButton.jsx';
import { Field, inputCls } from './fields.jsx';
import { snapshotFor, toolPlanItem } from '../../lib/planItems.js';

const FIELDS = [
  { key: 'standard', label: 'The standard', hint: 'What does "good" look like in the new way?' },
  { key: 'example', label: 'A real example', hint: 'Show it working in a situation people recognize.' },
  { key: 'mistake', label: 'The common mistake', hint: 'What do people get wrong, and how to spot it?' },
  { key: 'practice', label: 'Quick practice', hint: 'A 3-minute exercise to try it now.' },
  { key: 'blocker', label: 'Likely blocker', hint: 'What might stop people, and what to do about it?' },
];

export default function TenMinuteScriptBuilder({ topic }) {
  const { state, dispatch } = useAppState();
  const [vals, setVals] = useState(() => {
    const data = snapshotFor(state.savedPlan, topic)?.fields ?? {};
    return Object.fromEntries(FIELDS.filter((f) => typeof data[f.key] === 'string').map((f) => [f.key, data[f.key]]));
  });
  const [saved, setSaved] = useState(false);
  const filled = FIELDS.filter((f) => vals[f.key]?.trim());
  const script = filled.map((f) => `${f.label}: ${vals[f.key].trim()}`).join('\n\n');

  return (
    <Card>
      <div className="space-y-4">
        {FIELDS.map((f) => (
          <Field key={f.key} id={`tms-${f.key}`} label={f.label} hint={f.hint}>
            <textarea id={`tms-${f.key}`} aria-describedby={`tms-${f.key}-hint`} rows={2} className={inputCls} value={vals[f.key] ?? ''}
              onChange={(e) => { setVals((v) => ({ ...v, [f.key]: e.target.value })); setSaved(false); }} />
          </Field>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">{filled.length} of 5 filled. Fill at least 3 to save.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button disabled={filled.length < 3} onClick={() => {
          dispatch({ type: 'SAVE_PLAN_ITEM', item: toolPlanItem(topic, { title: '10-minute teaching script', why: 'A short, repeatable lesson on one new standard.', steps: filled.map((f) => `${f.label}: ${vals[f.key].trim()}`),
            data: { fields: Object.fromEntries(filled.map((f) => [f.key, vals[f.key].trim()])) } }) });
          setSaved(true);
        }}>Save to Plan</Button>
        {filled.length > 0 && <CopyButton text={script} label="Copy script" />}
        <SavedNote show={saved} />
      </div>
    </Card>
  );
}
