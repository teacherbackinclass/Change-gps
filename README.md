# Change GPS

A change navigation tool for individuals and people leaders. Deterministic scoring (no AI) diagnoses where someone is in a change and recommends next actions.

## Run it

```bash
npm install
npm run dev      # local dev server
npm test         # engine unit tests (node:test)
npm run build    # production build into dist/
```

Because it is a client-side SPA, any static host needs a fallback that serves `index.html` for unknown paths (for example `/map`).

## Layout

- `public/configs/` and `public/content/`: config and content loaded at boot via `configs/manifest.json`
- `src/ConfigContext.jsx`, `src/AppState.jsx`, `src/AppShell.jsx`: config loading, global state, layout and routes
- `src/lib/`: scoring engine, change curve, plan utils, coach search, reaction profile (all unit tested)
- `src/pages/`: the 10 routes; `src/pages/tools/`: the 5 interactive tools
- `scripts/gen-diagnose-config.mjs`: regenerates `01_diagnose_module_config.json`
