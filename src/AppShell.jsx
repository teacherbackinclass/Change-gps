import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowRight, Clipboard, Map, MapPin, Repeat2, Sparkles, Waves, Wrench, Circle, Users } from 'lucide-react';
import { useConfig } from './ConfigContext.jsx';
import { useAppState } from './AppState.jsx';
import { FOCUS } from './components/ui.jsx';
import { ROLE_LABELS } from './lib/labels.js';
import { hasUnsavedWork } from './lib/planProgress.js';
import { InstallButton, UpdateBanner } from './components/AppUpdates.jsx';
import DiagnosePage from './pages/DiagnosePage.jsx';
import DoNextPage from './pages/DoNextPage.jsx';
import ChangeMapPage from './pages/ChangeMapPage.jsx';
import ToolsListPage from './pages/ToolsListPage.jsx';
import ToolDetailPage from './pages/ToolDetailPage.jsx';
import RegulatePage from './pages/RegulatePage.jsx';
import SimulatorPage from './pages/SimulatorPage.jsx';
import CoachPage from './pages/CoachPage.jsx';
import CoachTopicPage from './pages/CoachTopicPage.jsx';
import PlanPage from './pages/PlanPage.jsx';
import TeamPage from './pages/TeamPage.jsx';
import ImportPage from './pages/ImportPage.jsx';

const ICONS = { 'map-pin': MapPin, map: Map, 'arrow-right': ArrowRight, tool: Wrench, wave: Waves, repeat: Repeat2, sparkle: Sparkles, clipboard: Clipboard, users: Users };

const FALLBACK_MODES = {
  FOCUS: { routes: ['/diagnose', '/do-next', '/map', '/plan'], gradient: 'from-indigo-50 via-slate-50 to-sky-50' },
  REFLECTION: { routes: ['/regulate'], gradient: 'from-teal-50 via-slate-50 to-violet-50' },
  DEFAULT: { routes: [], gradient: 'from-slate-50 via-white to-slate-100' },
};

function modeForPath(path, modes) {
  for (const [mode, def] of Object.entries(modes)) {
    if (def.routes?.some((r) => path === r || path.startsWith(`${r}/`))) return mode;
  }
  return 'DEFAULT';
}

function useAmbientMode(modes, hysteresisMs) {
  const { pathname } = useLocation();
  const target = modeForPath(pathname, modes);
  const [mode, setMode] = useState(target);
  useEffect(() => {
    if (target === mode) return undefined;
    const t = setTimeout(() => setMode(target), hysteresisMs);
    return () => clearTimeout(t);
  }, [target, mode, hysteresisMs]);
  return mode;
}

function RoleToggle({ options }) {
  const { state, dispatch } = useAppState();
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5" role="group" aria-label="Role">
      {options.map((o) => {
        const active = state.role === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => dispatch({ type: 'SET_ROLE', role: o.value })}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold sm:text-sm ${active ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'} ${FOCUS}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function ReduceMotionToggle() {
  const { state, dispatch } = useAppState();
  return (
    <button
      type="button"
      aria-pressed={state.reduceMotion}
      onClick={() => dispatch({ type: 'SET_REDUCE_MOTION', value: !state.reduceMotion })}
      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold sm:text-sm ${state.reduceMotion ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'} ${FOCUS}`}
    >
      Reduce motion
    </button>
  );
}

// Saving is off by default, so a refresh or closed tab erases everything.
// Once there is something to lose, say so, offer to keep it, and ask the
// browser to confirm before the page unloads.
function SaveReminder() {
  const { state, dispatch } = useAppState();
  const atRisk = hasUnsavedWork(state);
  const [dismissed, setDismissed] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (!atRisk) return undefined;
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [atRisk]);

  if (justSaved && state.hasProfile) {
    return (
      <div className="no-print border-b border-teal-200 bg-teal-50" role="status">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-sm text-teal-900">
          <span>Saved on this device. Your plan and diagnosis will be here next time. You can turn this off on the Plan page.</span>
          <button type="button" onClick={() => setJustSaved(false)} className={`rounded px-2 py-1 font-semibold underline ${FOCUS}`}>OK</button>
        </div>
      </div>
    );
  }
  if (!atRisk || dismissed) return null;
  return (
    <div className="no-print border-b border-amber-200 bg-amber-50" role="region" aria-label="Unsaved work" data-testid="save-reminder">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-sm text-amber-900">
        <span><span className="font-semibold">Your work isn't saved yet.</span> Refreshing or closing this tab will erase your diagnosis and plan.</span>
        <div className="flex gap-2">
          <button type="button" onClick={() => { dispatch({ type: 'SET_PROFILE_ENABLED', enabled: true }); setJustSaved(true); }}
            className={`rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 sm:text-sm ${FOCUS}`}>
            Save on this device
          </button>
          <button type="button" onClick={() => setDismissed(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 sm:text-sm ${FOCUS}`}>
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}

function NavItems({ items, compact = false }) {
  return items.map((item) => {
    const Icon = ICONS[item.icon] ?? Circle;
    return (
      <NavLink
        key={item.id}
        to={item.path}
        className={({ isActive }) =>
          `flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-100'} ${FOCUS}`
        }
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        <span className={compact ? 'whitespace-nowrap' : ''}>{item.label}</span>
      </NavLink>
    );
  });
}

function Layout() {
  const config = useConfig();
  const { state } = useAppState();
  const base = config.ui_base;
  const modes = base.ambient_background?.modes ?? FALLBACK_MODES;
  const mode = useAmbientMode(modes, base.ambient_background?.hysteresis_ms ?? 300);
  const gradient = modes[mode]?.gradient ?? FALLBACK_MODES.DEFAULT.gradient;
  // An item may list the roles it is for (Team View is for leaders); its route
  // stays reachable for everyone.
  const items = base.navigation.items.filter((it) => !Array.isArray(it.roles) || it.roles.includes(state.role));
  const roleOptions = base.role_toggle?.options ?? [
    { value: 'INDIVIDUAL', label: 'Individual' },
    { value: 'PEOPLE_LEADER', label: 'People Leader' },
  ];

  // On route change, move focus to <main> so keyboard and screen reader users
  // start at the new page's content rather than on the nav link they used.
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) { firstPath.current = false; return; }
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo?.(0, 0);
  }, [pathname]);

  const [announcement, setAnnouncement] = useState('');
  const firstRole = useRef(true);
  useEffect(() => {
    if (firstRole.current) { firstRole.current = false; return; }
    setAnnouncement(`Role changed to ${ROLE_LABELS[state.role]}. Content updated.`);
  }, [state.role]);

  return (
    <div className={`min-h-screen bg-gradient-to-br ${gradient} transition-colors duration-700 ${state.reduceMotion ? 'reduce-motion' : ''}`} data-ambient={mode}>
      <a href="#main" className={`sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 ${FOCUS}`}>Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="text-lg font-bold text-slate-900">{base.app_name ?? 'Change GPS'}</span>
          <div className="flex flex-wrap items-center gap-2">
            <RoleToggle options={roleOptions} />
            <ReduceMotionToggle />
            <InstallButton />
          </div>
        </div>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
          <NavItems items={items} compact />
        </nav>
        <UpdateBanner />
        <SaveReminder />
      </header>
      <div className="sr-only" aria-live="polite" role="status">{announcement}</div>
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 md:block">
          <nav aria-label="Main" className="sticky top-20 flex flex-col gap-1">
            <NavItems items={items} />
          </nav>
        </aside>
        <main id="main" ref={mainRef} className="min-w-0 flex-1 focus:outline-none" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<Navigate to="/diagnose" replace />} />
            <Route path="/diagnose" element={<DiagnosePage />} />
            <Route path="/do-next" element={<DoNextPage />} />
            <Route path="/map" element={<ChangeMapPage />} />
            <Route path="/tools" element={<ToolsListPage />} />
            <Route path="/tools/:toolSlug" element={<ToolDetailPage />} />
            <Route path="/regulate" element={<RegulatePage />} />
            <Route path="/simulator" element={<SimulatorPage />} />
            <Route path="/coach" element={<CoachPage />} />
            <Route path="/coach/:topicSlug" element={<CoachTopicPage />} />
            <Route path="/plan" element={<PlanPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="*" element={<Navigate to="/diagnose" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function AppShell() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}
