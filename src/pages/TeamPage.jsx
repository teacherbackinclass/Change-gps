import { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { MOVES } from '../data/moves.js';
import { PERSONAS, READINESS } from '../data/personas.js';
import { aggregateTeam, mergeSummaries, MIN_GROUP, parseTeamSummary } from '../lib/teamSummary.js';
import { BARRIER_LABELS, BRIDGES_LABELS, ROUTE_LABELS, ZONE_LABELS, label } from '../lib/labels.js';
import CopyButton from '../components/CopyButton.jsx';
import { Button, Card, FOCUS, LinkButton, PageHeader, SectionLabel } from '../components/ui.jsx';

const INVITE = `Hi team, I'd like a quick read on how this change is landing for us.

1. Open Change GPS and run Diagnose (the Quick Check takes about a minute; the Full Read about ten).
2. Go to Plan Builder and click "Download summary for my leader". Adding your name is optional.
3. Send me the file.

The file only has your overall results, not your answers to individual questions, and nothing is uploaded anywhere.`;

const ROUTE_COLORS = { REGULATE_FIRST: 'bg-rose-500', MICRO_MOVE_ONLY: 'bg-amber-500', NORMAL: 'bg-teal-500' };

function Bars({ title, counts, labels, n, colors = {} }) {
  const rows = Object.entries(counts).filter(([, c]) => c > 0);
  if (!rows.length) return null;
  return (
    <Card>
      <SectionLabel as="h3">{title}</SectionLabel>
      <dl className="mt-3 space-y-2">
        {rows.sort((a, b) => b[1] - a[1]).map(([k, c]) => (
          <div key={k} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-3 text-sm">
            <dt className="truncate font-semibold text-slate-800">{typeof labels === 'function' ? labels(k) : label(labels, k)}</dt>
            <dd className="h-3 rounded-full bg-slate-100" aria-hidden="true">
              <div className={`h-3 rounded-full ${colors[k] ?? 'bg-indigo-500'}`} style={{ width: `${(c / n) * 100}%` }} />
            </dd>
            <dd className="text-right tabular-nums text-slate-700">{c}<span className="sr-only"> of {n}</span></dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Focus({ agg }) {
  const f = agg.focus;
  if (!f) return null;
  const move = MOVES[f.barrier];
  return (
    <Card className="border-indigo-200">
      <SectionLabel as="h2">Where to focus first</SectionLabel>
      {f.kind === 'LOAD' ? (
        <>
          <p className="mt-2 text-lg font-bold text-slate-900">Lighten the load before adding anything new</p>
          <p className="mt-1 text-sm text-slate-700">
            {agg.overloaded} of {agg.n} people are carrying more than they can take on right now. Before pushing the change forward, cut or pause something, give people time back, and check in one-to-one. After that, the most common barrier is {label(BARRIER_LABELS, f.barrier)}.
          </p>
          <LinkButton to="/regulate" className="mt-3">Open Regulate</LinkButton>
        </>
      ) : (
        <>
          <p className="mt-2 text-lg font-bold text-slate-900">{label(BARRIER_LABELS, f.barrier)}: {move?.title}</p>
          <p className="mt-1 text-sm text-slate-700">
            {Math.round(f.share * 100)}% of your team ({agg.barriers[f.barrier]} of {agg.n}) are stuck at {label(BARRIER_LABELS, f.barrier)}. {move?.role_framing.PEOPLE_LEADER}
          </p>
          {move && <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">{move.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
        </>
      )}
      {agg.stretched > 0 && f.kind !== 'LOAD' && (
        <p className="mt-3 text-sm text-amber-800">{agg.stretched} {agg.stretched === 1 ? 'person is' : 'people are'} stretched, so keep asks small: 15 minutes or less.</p>
      )}
    </Card>
  );
}

export default function TeamPage() {
  const [list, setList] = useState([]); // in memory only, never stored
  const [note, setNote] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef(null);
  const agg = aggregateTeam(list);

  const load = async (files) => {
    const parsed = [];
    const bad = [];
    for (const f of Array.from(files ?? []).slice(0, 200)) {
      if (f.size > 100_000) { bad.push(`${f.name} (too large)`); continue; }
      const { summary, error } = parseTeamSummary(await f.text());
      if (summary) parsed.push(summary); else bad.push(`${f.name} (${error})`);
    }
    const { list: next, added, replaced, unchanged } = mergeSummaries(list, parsed);
    setList(next);
    const parts = [];
    if (added) parts.push(`Added ${added} ${added === 1 ? 'person' : 'people'}.`);
    if (replaced) parts.push(`Updated ${replaced} with a newer file.`);
    if (unchanged) parts.push(`${unchanged} already loaded.`);
    if (bad.length) parts.push(`Couldn't read: ${bad.join(', ')}.`);
    setNote(parts.join(' ') || 'No files loaded.');
  };

  const onDrop = (e) => { e.preventDefault(); setDragging(false); load(e.dataTransfer.files); };

  return (
    <div className="max-w-4xl">
      <PageHeader title="Team View" subtitle="See your team's combined picture from the summary files they send you.">
        {list.length > 0 && (
          <div className="no-print flex gap-2">
            <Button variant="secondary" onClick={() => window.print()}>Print</Button>
            <Button variant="danger" onClick={() => { setList([]); setNote('Cleared.'); }}>Clear all</Button>
          </div>
        )}
      </PageHeader>

      <Card className="no-print">
        <SectionLabel as="h2">How it works</SectionLabel>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>Send your team the message below.</li>
          <li>Each person runs Diagnose, then downloads a summary file from their Plan page and sends it to you.</li>
          <li>Load the files here. They're read on this device only: nothing is uploaded, and nothing is kept after you leave this page.</li>
        </ol>
        <div className="mt-3"><CopyButton text={INVITE} label="Copy message for your team" /></div>

        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mt-5 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center text-sm ${dragging ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300 bg-slate-50'}`}
        >
          <Upload className="h-6 w-6 text-slate-500" aria-hidden="true" />
          <p className="text-slate-700">Drop summary files here, or</p>
          <Button onClick={() => fileInput.current?.click()}>Choose files</Button>
          <input ref={fileInput} type="file" multiple accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true"
            onChange={(e) => { load(e.target.files); e.target.value = ''; }} />
        </div>
        <p className="mt-2 text-sm text-slate-700" role="status">{note}</p>
      </Card>

      {list.length > 0 && (
        <>
          {agg.small_group && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="note">
              <p className="font-semibold">Fewer than {MIN_GROUP} people loaded</p>
              <p className="mt-1">With a group this small, the combined picture can point to one person's results. Use it to start a conversation, not to judge anyone.</p>
            </div>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-4">
            {[
              ['People', agg.n],
              ['Avg clarity', agg.clarity_mean == null ? '—' : `${agg.clarity_mean}/5`],
              ['Avg confidence', agg.confidence_mean == null ? '—' : `${agg.confidence_mean}/5`],
              ['Plan items done', agg.plan ? `${agg.plan.done} of ${agg.plan.total}` : '—'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print-card">
                <p className="text-xs font-semibold text-slate-500">{k}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{v}</p>
              </div>
            ))}
          </div>
          {agg.quick_count > 0 && (
            <p className="mt-2 text-xs text-slate-500">{agg.quick_count} of {agg.n} used the Quick Check, which doesn't measure clarity. Averages only count people who have a value.</p>
          )}

          <div className="mt-6"><Focus agg={agg} /></div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Bars title="Where the change is stuck" counts={agg.barriers} labels={BARRIER_LABELS} n={agg.n} />
            <Bars title="Capacity" counts={agg.routes} labels={ROUTE_LABELS} n={agg.n} colors={ROUTE_COLORS} />
            <Bars title="Zone of change" counts={agg.zones} labels={ZONE_LABELS} n={agg.n} />
            <Bars title="Transition phase" counts={agg.bridges} labels={BRIDGES_LABELS} n={agg.n} />
            {agg.persona_n > 0 && <Bars title={`Response style (${agg.persona_n} answered)`} counts={agg.personas} labels={(k) => PERSONAS[k]?.label ?? k} n={agg.persona_n} />}
            {agg.readiness_n > 0 && <Bars title={`Readiness to act (${agg.readiness_n} answered)`} counts={agg.readiness} labels={(k) => READINESS[k]?.label ?? k} n={agg.readiness_n} />}
          </div>

          <Card className="mt-6">
            <SectionLabel as="h2">Files loaded ({list.length})</SectionLabel>
            <ul className="mt-2 divide-y divide-slate-100 text-sm">
              {list.map((s, i) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-slate-800">
                    <span className="font-semibold">{s.name || `Person ${i + 1}`}</span>
                    <span className="text-slate-500"> · {s.mode === 'QUICK' ? 'Quick Check' : 'Full Read'}{s.created_at ? ` · ${new Date(s.created_at).toLocaleDateString()}` : ''}</span>
                  </span>
                  <button type="button" aria-label={`Remove ${s.name || `Person ${i + 1}`}`} onClick={() => setList((l) => l.filter((x) => x.id !== s.id))}
                    className={`no-print rounded p-1 text-slate-400 hover:text-rose-600 ${FOCUS}`}><X className="h-4 w-4" aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
