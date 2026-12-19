import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../AppState.jsx';
import { codeFromHash, decodeTransfer } from '../lib/planTransfer.js';
import { Button, Card, LinkButton, PageHeader } from '../components/ui.jsx';

/** Landing page for a transfer link or QR code: preview, then ask before adding. */
export default function ImportPage() {
  const { state, dispatch } = useAppState();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [saveHere, setSaveHere] = useState(true);
  const read = useRef(false);

  useEffect(() => {
    if (read.current) return;
    read.current = true;
    const code = codeFromHash(window.location.hash);
    // Drop the plan from the address bar and history once it has been read.
    window.history.replaceState(window.history.state, '', window.location.pathname);
    if (!code) { setResult({ error: 'This page opens a plan from a link or QR code, but no plan was found in the link.' }); return; }
    decodeTransfer(code).then(setResult);
  }, []);

  const add = () => {
    dispatch({ type: 'IMPORT_PLAN', items: result.items, diagnosis: result.diagnosis, reflection: result.reflection });
    if (saveHere && !state.hasProfile) dispatch({ type: 'SET_PROFILE_ENABLED', enabled: true });
    navigate('/plan');
  };

  const n = result?.items?.length ?? 0;
  const existing = Object.keys(state.savedPlan).length;
  return (
    <div className="max-w-xl">
      <PageHeader title="Open a plan from another device" />
      {!result && <Card><p className="text-sm text-slate-700">Reading the plan…</p></Card>}
      {result?.error && (
        <Card>
          <p className="font-semibold text-slate-900">Couldn't open this plan</p>
          <p className="mt-1 text-sm text-slate-700">{result.error}</p>
          <LinkButton to="/plan" className="mt-3">Go to Plan Builder</LinkButton>
        </Card>
      )}
      {result && !result.error && (
        <Card>
          <p className="font-semibold text-slate-900">This link holds {n} plan item{n === 1 ? '' : 's'}{result.diagnosis ? ' and a diagnosis' : ''}.</p>
          {n > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-slate-700">
              {result.items.slice(0, 8).map((it) => <li key={it.key}>{it.title}</li>)}
              {n > 8 && <li>and {n - 8} more</li>}
            </ul>
          )}
          {existing > 0 && <p className="mt-3 text-sm text-slate-700">Your plan on this device already has {existing} item{existing === 1 ? '' : 's'}. They'll be kept. If the same item is in both, the copy in this link is used.</p>}
          {result.diagnosis && state.currentDiagnosis && <p className="mt-2 text-sm text-slate-700">You already have a diagnosis on this device, so it will be kept.</p>}
          {!state.hasProfile && (
            <label className="mt-4 flex items-start gap-2 text-sm text-slate-800">
              <input type="checkbox" checked={saveHere} onChange={(e) => setSaveHere(e.target.checked)} className="mt-0.5 h-4 w-4 accent-indigo-600" />
              <span>Save on this device, so the plan is still here next time (you can turn this off on the Plan page)</span>
            </label>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={add}>Add to my plan</Button>
            <LinkButton to="/plan">Cancel</LinkButton>
          </div>
        </Card>
      )}
    </div>
  );
}
