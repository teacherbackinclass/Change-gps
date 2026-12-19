import { createContext, useContext, useEffect, useReducer } from 'react';
import { generatePlanId } from './lib/planUtils.js';
import { migrateSavedPlan } from './lib/planItems.js';

export const STORAGE_KEY = 'change_gps_profile_v2';
const AppStateContext = createContext(null);

function prefersReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function baseState() {
  return {
    role: 'PEOPLE_LEADER',
    hasProfile: false,
    profileData: { name: '', department: '' },
    currentDiagnosis: null,
    savedPlan: {},
    signals: { clarity: 0, confidence: 0, barrier_tag: 'AWARENESS', action_completed: false },
    planId: generatePlanId(),
    reduceMotion: prefersReducedMotion(),
    diagnoseHistory: [],
    reflection: '',
    shareId: generatePlanId(), // stable per person, so a leader's newer file replaces the older one
    diagnoseDraft: null, // { index, responses, updated_at } for a Full Read in progress
  };
}

function loadInitial() {
  const base = baseState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    if (!saved?.hasProfile) return base;
    return { ...base, ...saved, savedPlan: migrateSavedPlan(saved.savedPlan), hasProfile: true };
  } catch {
    return base;
  }
}

export function reducer(state, action) {
  switch (action.type) {
    case 'SET_ROLE':
      return { ...state, role: action.role };
    case 'SET_PROFILE_ENABLED':
      if (!action.enabled) {
        try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
        return baseState();
      }
      return { ...state, hasProfile: true, profileData: action.profileData ?? state.profileData };
    case 'SAVE_DIAGNOSIS': {
      const d = action.diagnosis;
      const entry = { ...d, saved_at: new Date().toISOString() };
      return {
        ...state,
        currentDiagnosis: entry,
        signals: { ...d.input_echo.signals },
        diagnoseHistory: [entry, ...state.diagnoseHistory].slice(0, 10),
        diagnoseDraft: d._internal?.mode === 'FULL' ? null : state.diagnoseDraft,
      };
    }
    case 'SET_DIAGNOSE_DRAFT':
      return { ...state, diagnoseDraft: action.draft ? { ...action.draft, updated_at: new Date().toISOString() } : null };
    case 'SET_REFLECTION':
      return { ...state, reflection: String(action.text ?? '').slice(0, 2000) };
    case 'SAVE_PLAN_ITEM': {
      const item = { ...action.item, saved_at: action.item.saved_at ?? new Date().toISOString() };
      return { ...state, savedPlan: { ...state.savedPlan, [item.key]: item } };
    }
    case 'REMOVE_PLAN_ITEM': {
      const next = { ...state.savedPlan };
      delete next[action.key];
      return { ...state, savedPlan: next };
    }
    case 'IMPORT_PLAN': {
      const now = new Date().toISOString();
      const savedPlan = { ...state.savedPlan };
      for (const it of action.items) savedPlan[it.key] = { ...it, saved_at: it.saved_at ?? now };
      const takeDiagnosis = action.diagnosis && !state.currentDiagnosis;
      return {
        ...state,
        savedPlan,
        ...(action.reflection && !state.reflection ? { reflection: action.reflection } : {}),
        ...(takeDiagnosis ? { currentDiagnosis: action.diagnosis, signals: { ...state.signals, ...action.diagnosis.input_echo.signals } } : {}),
      };
    }
    case 'TOGGLE_PLAN_ITEM_DONE': {
      const it = state.savedPlan[action.key];
      if (!it) return state;
      const done = !it.done;
      const savedPlan = { ...state.savedPlan, [action.key]: { ...it, done, done_at: done ? new Date().toISOString() : undefined } };
      const anyDone = Object.values(savedPlan).some((x) => x.done);
      return { ...state, savedPlan, signals: { ...state.signals, action_completed: anyDone } };
    }
    case 'RESET_PLAN':
      return { ...state, savedPlan: {}, planId: generatePlanId(), signals: { ...state.signals, action_completed: false } };
    case 'RESTORE_PLAN': {
      // Undo for remove and clear: put back the exact plan that was there.
      const anyDone = Object.values(action.savedPlan).some((x) => x.done);
      return { ...state, savedPlan: action.savedPlan, planId: action.planId ?? state.planId, signals: { ...state.signals, action_completed: anyDone } };
    }
    case 'SET_REDUCE_MOTION':
      return { ...state, reduceMotion: !!action.value };
    default:
      return state;
  }
}

export function AppStateProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitial);

  useEffect(() => {
    if (!state.hasProfile) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* quota */ }
  }, [state]);

  return <AppStateContext.Provider value={{ state, dispatch }}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
