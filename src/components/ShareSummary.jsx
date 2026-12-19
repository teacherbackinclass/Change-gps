import { useState } from 'react';
import { useAppState } from '../AppState.jsx';
import { buildTeamSummary } from '../lib/teamSummary.js';
import { planProgress } from '../lib/planProgress.js';
import { Button, Card, FOCUS, SectionLabel } from './ui.jsx';

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Lets a person download a results-only summary to send to their leader. */
export default function ShareSummary() {
  const { state } = useAppState();
  const [name, setName] = useState('');
  const [done, setDone] = useState(false);
  const d = state.currentDiagnosis;
  if (!d) return null;

  const onDownload = () => {
    const summary = buildTeamSummary(d, { name, planProgress: planProgress(state.savedPlan), id: state.shareId });
    download(`change-gps-summary-${summary.created_at.slice(0, 10)}.json`, JSON.stringify(summary, null, 2));
    setDone(true);
  };

  return (
    <Card className="no-print mt-8" id="share">
      <SectionLabel as="h2">Share with your leader</SectionLabel>
      <p className="mt-1 text-sm text-slate-700">
        Download a small file with your results (barrier, zone, phase, capacity and how many plan items you've done) and send it to your leader. It doesn't include your answers to individual questions, your plan's text or your reflection. Your leader opens it in Team View. Nothing is uploaded anywhere.
      </p>
      <label htmlFor="share-name" className="mt-3 block text-sm font-semibold text-slate-900">Your name <span className="font-normal text-slate-500">(optional, leave blank to stay anonymous)</span></label>
      <input id="share-name" value={name} maxLength={60} onChange={(e) => { setName(e.target.value); setDone(false); }}
        className={`mt-1 w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm ${FOCUS}`} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={onDownload}>Download summary for my leader</Button>
        <p className="text-sm text-teal-700" aria-live="polite">{done ? 'Downloaded. Send the file to your leader by email or chat.' : ''}</p>
      </div>
    </Card>
  );
}
