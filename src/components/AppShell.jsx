import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import {
  ArrowRight, Clipboard, Map, MapPin, Menu, Navigation, Repeat2, SlidersHorizontal, Sparkles, Waves, Wrench, X,
} from 'lucide-react';
import { useConfig } from '../config/ConfigContext';
import { useAppState } from './AppState';

import DiagnosePage   from '../pages/DiagnosePage';
import DoNextPage     from '../pages/DoNextPage';
import ToolsListPage  from '../pages/ToolsListPage';
import ToolDetailPage from '../pages/ToolDetailPage';
import ChangeMapPage  from '../pages/ChangeMapPage';
import RegulatePage   from '../pages/RegulatePage';
import SimulatorPage  from '../pages/SimulatorPage';
import CoachPage      from '../pages/CoachPage';
import CoachTopicPage from '../pages/CoachTopicPage';
import PlanPage       from '../pages/PlanPage';

const ICON_MAP = {
  'map-pin':     MapPin,
  'map':         Map,
  'arrow-right': ArrowRight,
  'tool':        Wrench,
  'wave':        Waves,
  'repeat':      Repeat2,
  'sparkle':     Sparkles,
  'clipboard':   Clipboard,
};

// Narrow screens: shorter labels so the header fits at large text sizes.
const SHORT_ROLE = { INDIVIDUAL: 'Individual', PEOPLE_LEADER: 'Leader' };

function NavIcon({ id, className }) {
  const Comp = ICON_MAP[id];
  return Comp ? <Comp className={className} aria-hidden="true" /> : null;
}

// ─── ambient background ──────────────────────────────────────────────────────
// Decorative only: no text sits on it and it carries no meaning.
const ROUTE_MODE = {
  '/regulate': 'Reflection',
  '/diagnose': 'Focus',
  '/do-next':  'Focus',
  '/map':      'Focus',
  '/plan':     'Focus',
};

function AmbientBackground({ reduceMotion, highContrast }) {
  const { pathname } = useLocation();
  const [mode, setMode] = useState('Default');

  useEffect(() => {
    const t = setTimeout(() => setMode(ROUTE_MODE[pathname] || 'Default'), 300);
    return () => clearTimeout(t);
  }, [pathname]);

  if (highContrast) return null;

  const base =
    mode === 'Reflection' ? 'from-violet-100 via-indigo-50 to-slate-100'
    : mode === 'Focus'    ? 'from-indigo-50 via-slate-50 to-sky-50'
    :                       'from-slate-100 via-indigo-50/40 to-slate-100';

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none">
      <div className={`absolute inset-0 bg-gradient-to-br ${base} transition-colors duration-700`} />
      {!reduceMotion && (
        <>
          <div className="absolute -top-24 -left-24 w-[520px] h-[520px] bg-indigo-200/30 rounded-full blur-3xl" />
          <div className="absolute top-32 -right-32 w-[520px] h-[520px] bg-violet-200/25 rounded-full blur-3xl" />
        </>
      )}
    </div>
  );
}

// ─── display settings ────────────────────────────────────────────────────────
function DisplaySettings({ onClose }) {
  const { state, dispatch } = useAppState();
  const panelRef = useRef(null);

  useEffect(() => {
    panelRef.current?.querySelector('button')?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      ref={panelRef}
      id="display-settings"
      role="region"
      aria-label="Display settings"
      className="absolute right-3 top-full mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-lg p-4 space-y-4 z-50"
    >
      <div>
        <div className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">Text size</div>
        <div role="group" aria-label="Text size" className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-lg">
          {['S', 'M', 'L', 'XL'].map(s => (
            <button
              key={s}
              onClick={() => dispatch({ type: 'SET_TEXT_SIZE', payload: s })}
              aria-pressed={state.textSize === s}
              className={`py-1.5 rounded-md text-sm font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
                state.textSize === s ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <ToggleRow
        label="High contrast"
        description="Stronger text and borders, no background effects."
        checked={state.highContrast}
        onChange={(v) => dispatch({ type: 'SET_HIGH_CONTRAST', payload: v })}
      />
      <ToggleRow
        label="Reduce motion"
        description="Turns off animation, including the breathing orb."
        checked={state.reduceMotion}
        onChange={(v) => dispatch({ type: 'SET_REDUCE_MOTION', payload: v })}
      />

      <button
        onClick={onClose}
        className="w-full py-2 rounded-lg text-sm font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none"
      >
        Done
      </button>
    </div>
  );
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="text-sm font-semibold text-slate-800">{label}</div>
        <div className="text-xs text-slate-500">{description}</div>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-11 h-6 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:outline-none ${
          checked ? 'bg-indigo-600' : 'bg-slate-300'
        }`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}

// ─── navigation list (shared by sidebar and phone drawer) ───────────────────
function NavList({ items }) {
  const { state, dispatch } = useAppState();
  return (
    <div className="p-3 flex flex-col gap-1 flex-1 overflow-y-auto">
      <div className="text-xs font-bold tracking-wider text-slate-500 uppercase mb-2 mt-2 px-2">Navigate</div>
      {items.map(item => (
        <NavLink
          key={item.id}
          to={item.route}
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
              isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`
          }
        >
          <NavIcon id={item.icon} className="w-4 h-4 shrink-0" />
          <span>{item.label}</span>
        </NavLink>
      ))}

      <div className="mt-auto mb-1 p-3 bg-slate-50 rounded-xl border border-slate-200">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-sm font-semibold text-slate-800">Profile Mode</span>
          <input
            type="checkbox"
            checked={state.hasProfile}
            onChange={(e) => dispatch({ type: 'SET_PROFILE_ENABLED', payload: e.target.checked })}
            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            aria-describedby="profile-desc"
          />
        </label>
        <p id="profile-desc" className="text-xs text-slate-500 leading-relaxed mt-1">
          Off: nothing is saved when you close the tab. On: your diagnosis and plan are kept on this device only.
        </p>
      </div>
    </div>
  );
}

// ─── shell ───────────────────────────────────────────────────────────────────
function InnerShell() {
  const { config } = useConfig();
  const { state, dispatch } = useAppState();
  const location = useLocation();

  const navItems    = config.ui?.global_layout?.navigation?.items || [];
  const roleOptions = config.ui?.global_layout?.top_bar?.role_toggle?.options || [];

  const [announcement, setAnnouncement] = useState('');
  const [menuOpen, setMenuOpen]         = useState(false);
  const [displayOpen, setDisplayOpen]   = useState(false);
  const mainRef = useRef(null);

  // New page: close menus and start at the top.
  useEffect(() => {
    setMenuOpen(false);
    mainRef.current?.scrollTo?.({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const handleRoleToggle = useCallback((value) => {
    if (value === state.role) return;
    dispatch({ type: 'SET_ROLE', payload: value });
    const label = roleOptions.find(o => o.value === value)?.label || value;
    setAnnouncement(`Showing ${label} view for the same page.`);
  }, [state.role, dispatch, roleOptions]);

  const closeDisplay = useCallback(() => setDisplayOpen(false), []);

  return (
    <div className="h-dvh font-sans text-slate-900 flex flex-col relative">
      <AmbientBackground reduceMotion={state.reduceMotion} highContrast={state.highContrast} />

      <a
        href="#main-content"
        onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-indigo-600 focus:text-white focus:font-semibold"
      >
        Skip to content
      </a>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      {/* ── top bar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm print:hidden">
        <div className="relative flex items-center justify-between px-3 lg:px-6 h-16 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              className="md:hidden p-2 -ml-1 rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 font-black text-lg sm:text-xl tracking-tight text-slate-900">
              <span className="hidden sm:flex w-8 h-8 rounded-lg bg-indigo-600 text-white items-center justify-center shrink-0" aria-hidden="true">
                <Navigation className="w-4 h-4" />
              </span>
              <span className="hidden sm:inline">Change GPS</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <div role="group" aria-label="View as" className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
              {roleOptions.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => handleRoleToggle(opt.value)}
                  aria-pressed={state.role === opt.value}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none whitespace-nowrap ${
                    state.role === opt.value ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="sm:hidden">{SHORT_ROLE[opt.value] || opt.label}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              ))}
            </div>

            <button
              onClick={() => setDisplayOpen(o => !o)}
              aria-label="Display settings"
              aria-expanded={displayOpen}
              aria-controls="display-settings"
              className={`p-2 rounded-lg border focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
                displayOpen ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>

          {displayOpen && <DisplaySettings onClose={closeDisplay} />}
        </div>
      </header>

      {/* ── phone drawer ────────────────────────────────────────────────── */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-50 print:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
          <nav
            id="mobile-nav"
            aria-label="Main navigation"
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-xl flex flex-col"
          >
            <div className="flex items-center justify-between px-4 h-16 border-b border-slate-200">
              <span className="font-black text-lg">Change GPS</span>
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                autoFocus
                className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <NavList items={navItems} />
          </nav>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <nav aria-label="Main navigation" className="w-56 bg-white/95 border-r border-slate-200 shrink-0 hidden md:flex flex-col print:hidden">
          <NavList items={navItems} />
        </nav>

        <main
          ref={mainRef}
          id="main-content"
          tabIndex={-1}
          className="flex-1 overflow-y-auto px-4 py-4 lg:p-8 focus:outline-none"
        >
          <Routes>
            <Route path="/"                 element={<Navigate to="/diagnose" replace />} />
            <Route path="/diagnose"         element={<DiagnosePage />} />
            <Route path="/do-next"          element={<DoNextPage />} />
            <Route path="/map"              element={<ChangeMapPage />} />
            <Route path="/tools"            element={<ToolsListPage />} />
            <Route path="/tools/:toolSlug"  element={<ToolDetailPage />} />
            <Route path="/regulate"         element={<RegulatePage />} />
            <Route path="/simulator"        element={<SimulatorPage />} />
            <Route path="/coach"            element={<CoachPage />} />
            <Route path="/coach/:topicSlug" element={<CoachTopicPage />} />
            <Route path="/plan"             element={<PlanPage />} />
            <Route path="*" element={
              <div className="max-w-3xl mx-auto bg-white p-6 rounded-2xl border border-slate-200">
                <h1 className="text-xl font-bold">Page not found</h1>
                <p className="text-slate-600 mt-2">Use the menu to pick a section.</p>
              </div>
            } />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function AppShell() {
  return (
    <HashRouter>
      <InnerShell />
    </HashRouter>
  );
}
