import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { generatePlanId } from '../lib/planUtils';

export const AppStateContext = createContext(null);

// Profile data (diagnosis, plan) is only stored when the user turns on
// Profile Mode. Display preferences hold nothing personal, so they are
// always remembered on this device.
const STORAGE_KEY = 'change_gps_profile_v2';
const DISPLAY_KEY = 'change_gps_display_v1';
const PERSIST_KEYS = ['role', 'hasProfile', 'profileData', 'currentDiagnosis', 'savedPlan', 'signals', 'planId', 'diagnoseHistory'];
const DISPLAY_KEYS = ['reduceMotion', 'textSize', 'highContrast'];

const osReduceMotion =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function createBase() {
  return {
    role:             'PEOPLE_LEADER',
    hasProfile:       false,
    profileData:      { name: '', department: '' },
    currentDiagnosis: null,
    savedPlan:        {},
    signals:          { clarity: 0, confidence: 0, barrier_tag: 'AWARENESS', action_completed: false },
    planId:           generatePlanId(),
    diagnoseHistory:  [],
    reduceMotion:     !!osReduceMotion,
    textSize:         'M',
    highContrast:     false,
  };
}

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, state, keys) {
  try {
    const sub = {};
    for (const k of keys) sub[k] = state[k];
    localStorage.setItem(key, JSON.stringify(sub));
  } catch { /* storage unavailable (private mode etc.) */ }
}

function init() {
  const base = createBase();
  const profile = read(STORAGE_KEY);
  const display = read(DISPLAY_KEY);
  return {
    ...base,
    ...(profile?.hasProfile ? profile : {}),
    ...(display || {}),
  };
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_ROLE':
      return { ...state, role: action.payload };

    case 'SET_PROFILE_ENABLED': {
      if (!action.payload) {
        try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
        const base = createBase();
        return {
          ...base,
          reduceMotion: state.reduceMotion,
          textSize: state.textSize,
          highContrast: state.highContrast,
        };
      }
      return { ...state, hasProfile: true };
    }

    case 'SAVE_DIAGNOSIS': {
      const diag    = action.payload;
      const signals = diag?.input_echo?.signals || state.signals;
      const entry   = { ...diag, savedAt: new Date().toISOString() };
      return {
        ...state,
        currentDiagnosis: diag,
        signals,
        diagnoseHistory: [...(state.diagnoseHistory || []).slice(-9), entry],
      };
    }

    case 'SAVE_PLAN_ITEM': {
      const { key, value } = action.payload;
      return { ...state, savedPlan: { ...state.savedPlan, [key]: value } };
    }

    case 'REMOVE_PLAN_ITEM': {
      const next = { ...state.savedPlan };
      delete next[action.payload];
      return { ...state, savedPlan: next };
    }

    case 'RESET_PLAN':
      return { ...state, savedPlan: {}, planId: generatePlanId() };

    case 'SET_REDUCE_MOTION':
      return { ...state, reduceMotion: !!action.payload };

    case 'SET_TEXT_SIZE':
      return { ...state, textSize: action.payload };

    case 'SET_HIGH_CONTRAST':
      return { ...state, highContrast: !!action.payload };

    default:
      return state;
  }
}

const TEXT_SIZE_PX = { S: 14, M: 16, L: 18, XL: 20 };

export function AppStateProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, init);

  useEffect(() => {
    if (state.hasProfile) write(STORAGE_KEY, state, PERSIST_KEYS);
  }, [state]);

  useEffect(() => {
    write(DISPLAY_KEY, state, DISPLAY_KEYS);
    const root = document.documentElement;
    root.style.fontSize = `${TEXT_SIZE_PX[state.textSize] || 16}px`;
    root.classList.toggle('hc', state.highContrast);
    root.classList.toggle('reduce-motion', state.reduceMotion);
  }, [state.reduceMotion, state.textSize, state.highContrast]);

  return (
    <AppStateContext.Provider value={{ state, dispatch }}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
