import React, { createContext, useContext, useMemo } from 'react';
import { loadConfig } from './loadConfig';

const ConfigContext = createContext(null);

let cached = null;
let loadError = null;
try {
  cached = loadConfig();
} catch (e) {
  loadError = e;
}

export function ConfigProvider({ children }) {
  const value = useMemo(() => ({ config: cached }), []);

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-6">
          <h1 className="text-xl font-bold text-slate-900">Content files have a problem</h1>
          <p className="text-slate-600 mt-2">Check the JSON files in <code className="bg-slate-100 px-1 rounded">src/data</code>.</p>
          <pre className="mt-4 text-xs bg-slate-50 border rounded-lg p-3 overflow-auto whitespace-pre-wrap">{String(loadError.message)}</pre>
        </div>
      </div>
    );
  }

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig must be used within ConfigProvider');
  return ctx;
}
