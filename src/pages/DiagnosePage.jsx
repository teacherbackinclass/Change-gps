import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Gauge } from 'lucide-react';
import { useConfig } from '../ConfigContext.jsx';
import { useAppState } from '../AppState.jsx';
import { scoreDiagnose, scoreQuick } from '../lib/diagnoseEngine.js';
import { doNextFraming } from '../lib/doNextFraming.js';
import { BARRIER_LABELS, BRIDGES_LABELS, ROUTE_LABELS, ZONE_LABELS, label } from '../lib/labels.js';
import { historyRow, historyTrend } from '../lib/planProgress.js';
import { PERSONAS, READINESS, readinessBand } from '../data/personas.js';
import { Button, Card, FOCUS, LinkButton, PageHeader, RouteHintBanner, SectionLabel } from '../components/ui.jsx';

const LIKERT_LABELS = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];

function ModeSelector({ onPick, draft, moduleCount }) {
  const opts = [
    { id: 'QUICK', title: 'Quick Check', meta: '3 questions · about 1 minute', body: 'A fast read on what is getting in the way.', Icon: Clock },
    { id: 'FULL', title: draft ? 'Resume Full Read' : 'Full Read', meta: draft ? `In progress · module ${Math.min(draft.index + 1, moduleCount)} of ${moduleCount}` : '7 modules · about 10 minutes', body: draft ? 'Pick up where you left off. Your answers so far are kept.' : 'A fuller picture across barrier, load, clarity, zone and transition.', Icon: Gauge },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {opts.map(({ id, title, meta, body, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onPick(id)}
          className={`rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm hover:border-indigo-300 hover:shadow ${FOCUS}`}
        >
          <Icon className="h-6 w-6 text-indigo-600" aria-hidden="true" />
          <p className="mt-3 font-bold text-slate-900">{title}</p>
          <p className="text-xs font-semibold text-slate-500">{meta}</p>
          <p className="mt-2 text-sm text-slate-700">{body}</p>
        </button>
      ))}
    </div>
  );
}

function OptionGrid({ name, options, value, onChange }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={name}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`rounded-xl border px-4 py-3 text-left text-sm ${active ? 'border-indigo-500 bg-indigo-50 font-semibold text-indigo-800' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'} ${FOCUS}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function QuickCheck({ items, onDone, onBack }) {
  const [answers, setAnswers] = useState({});
  const complete = items.every((q) => answers[q.id] !== undefined);
  return (
    <Card>
      <SectionLabel>Quick Check</SectionLabel>
      <ol className="mt-4 space-y-6">
        {items.map((q, i) => (
          <li key={q.id}>
            <p id={`${q.id}-label`} className="mb-2 font-semibold text-slate-900">{i + 1}. {q.text}</p>
            <OptionGrid name={q.text} options={q.options} value={answers[q.id]} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />
          </li>
        ))}
      </ol>
      <div className="mt-6 flex justify-between gap-3">
        <Button variant="ghost" onClick={onBack}>Back</Button>
        <Button disabled={!complete} onClick={() => onDone({ valence: answers.QC_VALENCE, barrier: answers.QC_BARRIER, bridge: answers.QC_BRIDGE })}>
          See my next move
        </Button>
      </div>
    </Card>
  );
}

function LikertItem({ item, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-slate-900">{item.text}</legend>
      <div className="flex flex-wrap gap-2">
        {[0, 1, 2, 3, 4].map((v) => {
          const active = value === v;
          return (
            <button
              key={v}
              type="button"
              aria-pressed={active}
              aria-label={`${v} – ${LIKERT_LABELS[v]}`}
              onClick={() => onChange(v)}
              className={`h-10 w-12 rounded-lg border text-sm font-semibold ${active ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'} ${FOCUS}`}
            >
              {v}
            </button>
          );
        })}
      </div>
      <div className="mt-1 flex w-[17rem] justify-between text-xs text-slate-500" aria-hidden="true">
        <span>Strongly disagree</span><span>Strongly agree</span>
      </div>
    </fieldset>
  );
}

function FullRead({ modules, threshold, draft, onDraft, onDone, onBack }) {
  const [index, setIndex] = useState(() => Math.min(Math.max(0, draft?.index ?? 0), modules.length - 1));
  const [responses, setResponses] = useState(() => (draft?.responses && typeof draft.responses === 'object' ? draft.responses : {}));
  // Keep progress in app state so leaving the page (or, with saving on,
  // closing the tab) doesn't lose it. Nothing is kept until the first answer.
  useEffect(() => {
    if (Object.keys(responses).length) onDraft({ index, responses });
  }, [index, responses]); // eslint-disable-line react-hooks/exhaustive-deps
  const mod = modules[index];
  const modResp = responses[mod.id] ?? {};
  const answered = mod.items.filter((it) => modResp[it.id] !== undefined).length;
  const canContinue = mod.required ? answered / mod.items.length >= threshold : true;
  const isLast = index === modules.length - 1;
  const pct = Math.round((index / modules.length) * 100);

  const setAnswer = (itemId, v) => setResponses((r) => ({ ...r, [mod.id]: { ...(r[mod.id] ?? {}), [itemId]: v } }));
  const next = (skip = false) => {
    const resp = skip ? { ...responses, [mod.id]: {} } : responses;
    if (skip) setResponses(resp);
    if (isLast) onDone(resp);
    else { setIndex((i) => i + 1); window.scrollTo?.({ top: 0 }); }
  };

  return (
    <Card>
      <div className="mb-4">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
          <span>Module {index + 1} of {modules.length}{mod.required ? '' : ' · optional'}</span>
          <span>{pct}%</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Diagnosis progress">
          <div className="h-2 rounded-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <h2 className="text-lg font-bold text-slate-900">{mod.title}</h2>
      {mod.intro && <p className="mt-1 text-sm text-slate-700">{mod.intro}</p>}
      <div className="mt-5 space-y-6">
        {mod.items.map((it) =>
          it.type === 'LIKERT_0_4' ? (
            <LikertItem key={it.id} item={it} value={modResp[it.id]} onChange={(v) => setAnswer(it.id, v)} />
          ) : (
            <div key={it.id}>
              <p className="mb-2 text-sm font-semibold text-slate-900">{it.text}</p>
              <OptionGrid name={it.text} options={it.options} value={modResp[it.id]} onChange={(v) => setAnswer(it.id, v)} />
            </div>
          )
        )}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => (index === 0 ? onBack() : setIndex((i) => i - 1))}>Back</Button>
        <div className="flex items-center gap-2">
          {mod.required && !canContinue && (
            <span className="text-xs text-slate-500">Answer at least {Math.ceil(mod.items.length * threshold)} of {mod.items.length} to continue</span>
          )}
          {!mod.required && <Button variant="secondary" onClick={() => next(true)}>Skip</Button>}
          <Button disabled={!canContinue} onClick={() => next(false)}>{isLast ? 'See my results' : 'Continue'}</Button>
        </div>
      </div>
    </Card>
  );
}

const TREND_STYLES = { FORWARD: 'border-teal-200 bg-teal-50 text-teal-900', BACK: 'border-amber-200 bg-amber-50 text-amber-900', SAME: 'border-slate-200 bg-slate-50 text-slate-800' };

function TrendNote({ trend }) {
  if (!trend) return null;
  return (
    <div className={`mt-4 rounded-xl border p-3 text-sm ${TREND_STYLES[trend.direction]}`} data-testid="trend">
      <p><span className="font-semibold">Since {trend.since ? formatStamp(trend.since) : 'last time'}:</span> {trend.text}</p>
    </div>
  );
}

const formatStamp = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

function History({ history, onView }) {
  if (!history.length) return null;
  return (
    <Card className="mt-6">
      <SectionLabel as="h2">Your diagnosis history</SectionLabel>
      <p className="mt-1 text-sm text-slate-700">Run a check every week or two to see how you're moving through the change.</p>
      <TrendNote trend={historyTrend(history)} />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Past diagnoses, newest first</caption>
          <thead className="text-xs uppercase tracking-wide text-slate-500">
            <tr><th scope="col" className="py-1 pr-3">Date</th><th scope="col" className="py-1 pr-3">Type</th><th scope="col" className="py-1 pr-3">Barrier</th><th scope="col" className="py-1 pr-3">Zone</th><th scope="col" className="py-1 pr-3">Capacity</th><th scope="col" className="py-1"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {history.map((d, i) => {
              const r = historyRow(d);
              return (
                <tr key={r.saved_at ?? i}>
                  <th scope="row" className="py-2 pr-3 font-semibold text-slate-900">{r.saved_at ? formatStamp(r.saved_at) : '—'}{i === 0 && <span className="ml-1 text-xs font-normal text-slate-500">(latest)</span>}</th>
                  <td className="py-2 pr-3">{r.mode === 'QUICK' ? 'Quick' : 'Full'}</td>
                  <td className="py-2 pr-3">{r.barrier}</td>
                  <td className="py-2 pr-3">{label(ZONE_LABELS, r.zone)}</td>
                  <td className="py-2 pr-3">{label(ROUTE_LABELS, r.route)}</td>
                  <td className="py-2 text-right"><button type="button" onClick={() => onView(d, i)} className={`font-semibold text-indigo-700 underline ${FOCUS}`}>View</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function MoreAboutYou({ diagnosis, role }) {
  const persona = PERSONAS[diagnosis._internal.persona_label];
  const band = readinessBand(diagnosis._internal.pod_mean_0_4);
  const readiness = READINESS[band];
  if (!persona && !readiness) return null;
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2" data-testid="more-about-you">
      {persona && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          <p className="text-xs font-semibold text-slate-500">How you tend to respond</p>
          <p className="mt-1 text-lg font-bold text-slate-900">{persona.label}</p>
          <p className="mt-1">{persona.summary}</p>
          <p className="mt-2"><span className="font-semibold text-slate-900">Watch for:</span> {persona.watch_for}</p>
          <p className="mt-2">{persona.role_framing[role]}</p>
        </div>
      )}
      {readiness && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          <p className="text-xs font-semibold text-slate-500">Readiness to act</p>
          <p className="mt-1 text-lg font-bold text-slate-900">{readiness.label}</p>
          <p className="mt-1">{readiness.body}</p>
          {diagnosis._internal.pod_route_override === 'REGULATE_FIRST' && (
            <p className="mt-2 font-semibold text-rose-800">Low readiness plus a heavy load is why we suggest regulating first.</p>
          )}
        </div>
      )}
    </div>
  );
}

export function ResultSummary({ diagnosis, trend = null }) {
  const { state } = useAppState();
  const w = diagnosis.coach.where_you_likely_are;
  const framing = doNextFraming(diagnosis);
  const lenses = [
    { title: 'Where the change is stuck', value: label(BARRIER_LABELS, w.adkar_barrier === 'UNKNOWN' ? 'UNKNOWN' : w.adkar_barrier), note: w.adkar_barrier === 'UNKNOWN' ? `Lowest area: ${label(BARRIER_LABELS, diagnosis.input_echo.signals.barrier_tag)}` : 'ADKAR barrier' },
    { title: 'Transition phase', value: label(BRIDGES_LABELS, w.bridges_phase), note: 'Bridges' },
    { title: 'Zone of change', value: label(ZONE_LABELS, w.zones_of_change), note: 'Change curve' },
  ];
  return (
    <div aria-live="polite">
      <RouteHintBanner hint={diagnosis._internal.final_route_hint} />
      <Card>
        <SectionLabel>Where you likely are</SectionLabel>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {lenses.map((l) => (
            <div key={l.title} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">{l.title}</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{l.value}</p>
              <p className="text-xs text-slate-500">{l.note}</p>
            </div>
          ))}
        </div>
        {framing.kind.startsWith('LOAD_NOT_BARRIER') && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
            <p className="font-semibold text-slate-900">{framing.title}</p>
            <p className="mt-1">{framing.body}</p>
          </div>
        )}
        <MoreAboutYou diagnosis={diagnosis} role={state.role} />
        <TrendNote trend={trend} />
        <p className="mt-4 text-sm text-slate-700">{w.confidence_note}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <LinkButton to="/do-next" variant="primary">See my next best move</LinkButton>
          <LinkButton to="/map">See it on the map</LinkButton>
        </div>
      </Card>
    </div>
  );
}

export default function DiagnosePage() {
  const config = useConfig();
  const { state, dispatch } = useAppState();
  const navigate = useNavigate();
  const [mode, setMode] = useState(null);
  const [result, setResult] = useState(null);
  const [resultIndex, setResultIndex] = useState(0); // position in history; trend only for the latest
  const logic = config.diagnose_logic;
  const modules = useMemo(() => logic.modules, [logic]);

  const finishFull = (responses) => {
    const d = scoreDiagnose(responses, state.role, 'FULL');
    dispatch({ type: 'SAVE_DIAGNOSIS', diagnosis: d });
    setResult(d);
    setResultIndex(0);
    setMode('DONE');
  };
  const finishQuick = (answers) => {
    dispatch({ type: 'SAVE_DIAGNOSIS', diagnosis: scoreQuick(answers, state.role) });
    navigate('/do-next');
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Diagnose" subtitle="Find where you are in the change so the next step fits." />
      {mode === null && (
        <>
          <ModeSelector onPick={setMode} draft={state.diagnoseDraft} moduleCount={modules.length} />
          {state.diagnoseDraft && (
            <p className="mt-3 text-sm text-slate-600">
              You have a Full Read in progress. <button type="button" className={`font-semibold text-rose-700 underline ${FOCUS}`} onClick={() => dispatch({ type: 'SET_DIAGNOSE_DRAFT', draft: null })}>Discard it and start fresh</button>
            </p>
          )}
          {state.currentDiagnosis && (
            <p className="mt-4 text-sm text-slate-600">
              You have a saved diagnosis. <button type="button" className={`font-semibold text-indigo-700 underline ${FOCUS}`} onClick={() => { setResult(state.currentDiagnosis); setResultIndex(0); setMode('DONE'); }}>View last result</button>
            </p>
          )}
          <History history={state.diagnoseHistory} onView={(d, i) => { setResult(d); setResultIndex(i); setMode('DONE'); }} />
        </>
      )}
      {mode === 'QUICK' && <QuickCheck items={logic.quick_check.items} onDone={finishQuick} onBack={() => setMode(null)} />}
      {mode === 'FULL' && <FullRead modules={modules} threshold={logic.completion_threshold ?? 0.7} draft={state.diagnoseDraft} onDraft={(draft) => dispatch({ type: 'SET_DIAGNOSE_DRAFT', draft })} onDone={finishFull} onBack={() => setMode(null)} />}
      {mode === 'DONE' && result && (
        <>
          {resultIndex > 0 && result.saved_at && <p className="mb-3 text-sm text-slate-600">Showing your diagnosis from {formatStamp(result.saved_at)}.</p>}
          <ResultSummary diagnosis={result} trend={resultIndex === 0 ? historyTrend(state.diagnoseHistory) : null} />
          <Button variant="ghost" className="mt-4" onClick={() => { setResult(null); setMode(null); }}>Start again</Button>
        </>
      )}
    </div>
  );
}
