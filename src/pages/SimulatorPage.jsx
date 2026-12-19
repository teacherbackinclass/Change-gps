import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { useAppState } from '../AppState.jsx';
import { CURVE_DECISIONS, ROLEPLAY_DEFAULT, ROLEPLAY_PATTERNS, SCENARIOS } from '../data/simulator.js';
import { debriefChoice, debriefRun } from '../lib/simDebrief.js';
import { Button, Card, FOCUS, PageHeader, SavedNote, SectionLabel } from '../components/ui.jsx';

const TABS = [
  { id: 'scenarios', label: 'Scenarios' },
  { id: 'roleplay', label: 'Role-play' },
  { id: 'curve', label: 'Curve Sim' },
];

const FEEDBACK_STYLE = {
  4: { cls: 'border-teal-200 bg-teal-50 text-teal-900', tag: 'Strong' },
  2: { cls: 'border-amber-200 bg-amber-50 text-amber-900', tag: 'Partial' },
  1: { cls: 'border-rose-200 bg-rose-50 text-rose-900', tag: 'Reconsider' },
};

function Debrief({ debrief }) {
  if (debrief.needsDiagnosis) {
    return (
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        <p className="font-bold text-slate-900">Debrief</p>
        <p className="mt-1">
          <Link to="/diagnose" className={`font-semibold text-indigo-700 underline ${FOCUS}`}>Run a Quick Check</Link> and this debrief will tie your choice to your own barrier and load.
        </p>
      </div>
    );
  }
  return (
    <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-slate-800" data-testid="sim-debrief">
      <p className="font-bold text-slate-900">Debrief: what this means for you</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">{debrief.lines.map((l) => <li key={l}>{l}</li>)}</ul>
      <p className="mt-2"><span className="font-semibold">{debrief.moveLabel}:</span> {debrief.move.title}. First step: {debrief.move.firstStep}</p>
      <Link to="/do-next" className={`mt-1 inline-block font-semibold text-indigo-700 underline ${FOCUS}`}>Open it in Next Best Move</Link>
    </div>
  );
}

const debriefSteps = (db) => (db.needsDiagnosis ? [] : [...db.lines.map((l) => `Debrief: ${l}`), `${db.moveLabel}: ${db.move.title}`]);

function BranchingSection() {
  const { state, dispatch } = useAppState();
  const role = state.role;
  const [picks, setPicks] = useState({});
  const [saved, setSaved] = useState({});

  return (
    <div className="space-y-5">
      {SCENARIOS.map((sc) => {
        const pick = sc.choices.find((c) => c.id === picks[sc.id]);
        const style = pick && FEEDBACK_STYLE[pick.score];
        const debrief = pick && debriefChoice(pick, state.currentDiagnosis);
        return (
          <Card key={sc.id}>
            <h2 className="text-lg font-bold text-slate-900">{sc.title}</h2>
            <p className="mt-1 text-sm text-slate-700">{sc.setup[role]}</p>
            <SectionLabel className="mt-4">What do you do?</SectionLabel>
            <div className="mt-2 grid gap-2 sm:grid-cols-2" role="group" aria-label={`${sc.title} choices`}>
              {sc.choices.map((c) => (
                <button key={c.id} type="button" aria-pressed={picks[sc.id] === c.id}
                  onClick={() => { setPicks((p) => ({ ...p, [sc.id]: c.id })); setSaved((s) => ({ ...s, [sc.id]: false })); }}
                  className={`rounded-xl border px-4 py-3 text-left text-sm ${picks[sc.id] === c.id ? 'border-indigo-500 bg-indigo-50 text-indigo-900' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'} ${FOCUS}`}>
                  {c.label[role]}
                </button>
              ))}
            </div>
            <div aria-live="polite">
              {pick && (
                <div className={`mt-4 rounded-xl border p-4 text-sm ${style.cls}`}>
                  <p className="font-bold">{style.tag}</p>
                  <p className="mt-1">{pick.feedback[role]}</p>
                </div>
              )}
              {pick && <Debrief debrief={debrief} />}
            </div>
            {pick && (
              <div className="mt-4 flex items-center gap-3">
                <Button variant="secondary" onClick={() => {
                  dispatch({ type: 'SAVE_PLAN_ITEM', item: { key: `sim:scenario:${sc.id}`, source: 'Simulator · Scenario', title: sc.title, why: pick.feedback[role], steps: [`My choice: ${pick.label[role]}`, ...debriefSteps(debrief)] } });
                  setSaved((s) => ({ ...s, [sc.id]: true }));
                }}>Save to Plan</Button>
                <SavedNote show={saved[sc.id]} />
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

export function replyFor(text) {
  return ROLEPLAY_PATTERNS.find((p) => p.re.test(text))?.reply ?? ROLEPLAY_DEFAULT;
}

function RolePlaySection() {
  const { state, dispatch } = useAppState();
  const [messages, setMessages] = useState([{ from: 'coach', text: state.role === 'PEOPLE_LEADER'
    ? 'Practice a change conversation. Type what a team member might say, and I will respond as a coach would.'
    : 'Practice talking about the change. Tell me how it is going for you.' }]);
  const [draft, setDraft] = useState('');
  const [saved, setSaved] = useState(false);
  const exchanges = messages.filter((m) => m.from === 'you').length;

  const send = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((m) => [...m, { from: 'you', text }, { from: 'coach', text: replyFor(text) }]);
    setDraft('');
    setSaved(false);
  };

  return (
    <Card>
      <ul className="max-h-96 space-y-3 overflow-y-auto" aria-live="polite" aria-label="Conversation">
        {messages.map((m, i) => (
          <li key={i} className={`flex ${m.from === 'you' ? 'justify-end' : 'justify-start'}`}>
            <span className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.from === 'you' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-800'}`}>
              <span className="sr-only">{m.from === 'you' ? 'You: ' : 'Coach: '}</span>{m.text}
            </span>
          </li>
        ))}
      </ul>
      <form onSubmit={send} className="mt-4 flex gap-2">
        <label htmlFor="rp-input" className="sr-only">Your message</label>
        <input id="rp-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. I'm worried this won't work"
          className={`flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm ${FOCUS}`} />
        <Button type="submit" aria-label="Send"><Send className="h-4 w-4" aria-hidden="true" /></Button>
      </form>
      <div className="mt-4 flex items-center gap-3">
        <Button variant="secondary" disabled={exchanges < 2} onClick={() => {
          dispatch({ type: 'SAVE_PLAN_ITEM', item: { key: `sim:roleplay:${Date.now()}`, source: 'Simulator · Role-play', title: `Role-play session (${exchanges} exchanges)`, why: 'Practicing the words makes the real conversation easier.', steps: messages.filter((m) => m.from === 'you').map((m) => `I said: "${m.text}"`) } });
          setSaved(true);
        }}>Save session to Plan</Button>
        {exchanges < 2 && <span className="text-xs text-slate-500">Send at least 2 messages to save.</span>}
        <SavedNote show={saved} />
      </div>
    </Card>
  );
}

const START = { clarity: 40, adoption: 30, morale: 50 };
const clamp = (v) => Math.max(0, Math.min(100, v));

function interpret(m) {
  const avg = (m.clarity + m.adoption + m.morale) / 3;
  if (avg >= 65) return { title: 'The change is landing', body: 'Clear reasons, practice and reinforcement moved all three meters. This is the pattern to repeat.' };
  if (avg >= 45) return { title: 'Partial progress', body: 'Some moves helped and some cost you. Look at which meter dropped most and what caused it.' };
  return { title: 'The change is stalling', body: 'Skipping the why, pushing hard or piling on more change drains clarity and morale. Try a different path.' };
}

function CurveSimSection() {
  const { state, dispatch } = useAppState();
  const promptRef = useRef(null);
  const moved = useRef(false);
  const [step, setStep] = useState(0);
  const [meters, setMeters] = useState(START);
  const [log, setLog] = useState([]);
  const [saved, setSaved] = useState(false);
  const done = step >= CURVE_DECISIONS.length;

  const choose = (opt) => {
    setMeters((m) => ({ clarity: clamp(m.clarity + opt.effect.clarity), adoption: clamp(m.adoption + opt.effect.adoption), morale: clamp(m.morale + opt.effect.morale) }));
    setLog((l) => [...l, opt]);
    setStep((s) => s + 1);
    moved.current = true;
  };
  const reset = () => { setStep(0); setMeters(START); setLog([]); setSaved(false); moved.current = true; };
  const outcome = interpret(meters);
  const debrief = done ? debriefRun(log, state.currentDiagnosis) : null;
  // The option buttons vanish after each pick; send focus to the new prompt
  // (or the outcome) instead of letting it fall back to <body>.
  useEffect(() => {
    if (moved.current) promptRef.current?.focus();
  }, [step]);

  return (
    <Card>
      <div className="grid gap-3 sm:grid-cols-3">
        {[['clarity', 'Clarity', 'bg-sky-500'], ['adoption', 'Adoption', 'bg-indigo-600'], ['morale', 'Morale', 'bg-teal-500']].map(([k, lbl, cls]) => (
          <div key={k}>
            <div className="flex justify-between text-xs font-semibold text-slate-600"><span>{lbl}</span><span>{meters[k]}</span></div>
            <div className="mt-1 h-2.5 rounded-full bg-slate-100" role="progressbar" aria-label={lbl} aria-valuemin={0} aria-valuemax={100} aria-valuenow={meters[k]}>
              <div className={`h-2.5 rounded-full ${cls} transition-all duration-500`} style={{ width: `${meters[k]}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6" aria-live="polite">
        {!done ? (
          <>
            <SectionLabel>Decision {step + 1} of {CURVE_DECISIONS.length}</SectionLabel>
            <h2 ref={promptRef} tabIndex={-1} className="mt-1 font-semibold text-slate-900 focus:outline-none">{CURVE_DECISIONS[step].prompt}</h2>
            <div className="mt-3 grid gap-2">
              {CURVE_DECISIONS[step].options.map((o) => (
                <button key={o.label} type="button" onClick={() => choose(o)}
                  className={`rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-700 hover:border-indigo-300 ${FOCUS}`}>{o.label}</button>
              ))}
            </div>
          </>
        ) : (
          <>
            <SectionLabel>Outcome</SectionLabel>
            <h2 ref={promptRef} tabIndex={-1} className="mt-1 text-lg font-bold text-slate-900 focus:outline-none">{outcome.title}</h2>
            <p className="mt-1 text-sm text-slate-700">{outcome.body}</p>
            <Debrief debrief={debrief} />
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button onClick={() => {
                dispatch({ type: 'SAVE_PLAN_ITEM', item: { key: 'sim:curve', source: 'Simulator · Curve Sim', title: `Curve Sim: ${outcome.title}`, why: `${outcome.body} Final meters: clarity ${meters.clarity}, adoption ${meters.adoption}, morale ${meters.morale}.`, steps: [...log.map((o) => o.label), ...debriefSteps(debrief)] } });
                setSaved(true);
              }}>Save to Plan</Button>
              <Button variant="secondary" onClick={reset}>Run again</Button>
              <SavedNote show={saved} />
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

export default function SimulatorPage() {
  const [tab, setTab] = useState('scenarios');
  return (
    <div className="max-w-3xl">
      <PageHeader title="Simulator" subtitle="Rehearse change moments where mistakes are free." />
      <div className="mb-5 inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="tablist" aria-label="Simulator modes">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`rounded-md px-4 py-1.5 text-sm font-semibold ${tab === t.id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'} ${FOCUS}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'scenarios' && <BranchingSection />}
        {tab === 'roleplay' && <RolePlaySection />}
        {tab === 'curve' && <CurveSimSection />}
      </div>
    </div>
  );
}
