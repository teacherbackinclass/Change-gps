import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { validateConfig } from './lib/configValidate.js';

const ConfigContext = createContext(null);

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
  return res.json();
}

export function ConfigProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', config: null, error: null });

  const load = useCallback(async () => {
    setState({ status: 'loading', config: null, error: null });
    try {
      const manifest = await fetchJson('/configs/manifest.json');
      const entries = await Promise.all(
        Object.entries(manifest.files).map(async ([key, path]) => [key, await fetchJson(path)])
      );
      const config = { version: manifest.version, ...Object.fromEntries(entries) };
      const errors = validateConfig(config);
      if (errors.length) throw new Error(errors.join('; '));
      setState({ status: 'ready', config, error: null });
    } catch (err) {
      setState({ status: 'error', config: null, error: err.message || String(err) });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600" role="status">
        Loading config…
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" role="alert">
          <h1 className="font-bold text-slate-900">Couldn't load Change GPS</h1>
          <p className="mt-2 text-sm text-slate-700">{state.error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }
  return <ConfigContext.Provider value={state.config}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig must be used inside ConfigProvider');
  return ctx;
}
