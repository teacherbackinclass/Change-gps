import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Gauge } from 'lucide-react';
import { useConfig } from '../ConfigContext.jsx';
import { useAppState } from '../AppState.jsx';
import { scoreDiagnose, scoreQuick } from '../lib/diagnoseEngine.js';
import { doNextFraming } from '../lib/doNextFraming.js';
import { BARRIER_LABELS, BRIDGES_LABELS, ZONE_LABELS, label } from '../lib/labels.js';
import { Button, Card, FOCUS, LinkButton, PageHeader, RouteHintBanner, SectionLabel } from '../components/ui.jsx';

const LIKERT_LABELS = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];

function ModeSelector({ onPick }) {
  const opts = [
    { id: 'QUICK', title: 'Quick Check', meta: '3 questions · about 1 minute', body: 'A fast read on what is getting in the way.', Icon: Clock },
    { id: 'FULL', title: 'Full Read', meta: '7 modules · about 10 minutes', body: 'A fuller picture across barrier, load, clarity, zone and transition.', Icon: Gauge },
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

function FullRead({ modules, threshold, onDone, onBack }) {
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState({});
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

export function ResultSummary({ diagnosis }) {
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
  const logic = config.diagnose_logic;
  const modules = useMemo(() => logic.modules, [logic]);

  const finishFull = (responses) => {
    const d = scoreDiagnose(responses, state.role, 'FULL');
    dispatch({ type: 'SAVE_DIAGNOSIS', diagnosis: d });
    setResult(d);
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
          <ModeSelector onPick={setMode} />
          {state.currentDiagnosis && (
            <p className="mt-4 text-sm text-slate-600">
              You have a saved diagnosis. <button type="button" className={`font-semibold text-indigo-700 underline ${FOCUS}`} onClick={() => { setResult(state.currentDiagnosis); setMode('DONE'); }}>View last result</button>
            </p>
          )}
        </>
      )}
      {mode === 'QUICK' && <QuickCheck items={logic.quick_check.items} onDone={finishQuick} onBack={() => setMode(null)} />}
      {mode === 'FULL' && <FullRead modules={modules} threshold={logic.completion_threshold ?? 0.7} onDone={finishFull} onBack={() => setMode(null)} />}
      {mode === 'DONE' && result && (
        <>
          <ResultSummary diagnosis={result} />
          <Button variant="ghost" className="mt-4" onClick={() => { setResult(null); setMode(null); }}>Start again</Button>
        </>
      )}
    </div>
  );
}
