# Change GPS

A change navigation tool for individuals and people leaders. Deterministic scoring (no AI) diagnoses where someone is in a change and recommends next actions.

## Run it

```bash
npm install
npm run dev      # local dev server
npm test             # unit tests (node:test): engine, contract check, guardrails, debrief, plan import
npm run check:config # config-to-code contract check (also runs before every build)
npm run build        # production build into dist/
```

Because it is a client-side SPA, any static host needs a fallback that serves `index.html` for unknown paths (for example `/map`).

## Layout

- `public/configs/` and `public/content/`: config and content loaded at boot via `configs/manifest.json`
- `src/ConfigContext.jsx`, `src/AppState.jsx`, `src/AppShell.jsx`: config loading, global state, layout and routes
- `src/lib/`: scoring engine, change curve, plan utils, coach search, reaction profile (all unit tested)
- `src/pages/`: the 10 routes; `src/pages/tools/`: the 5 interactive tools
- `scripts/gen-diagnose-config.mjs`: regenerates `01_diagnose_module_config.json`
- `scripts/check-config.mjs`: fails the build if the JSON config drifts from the code (tool components, engine item ids, role keys, citations, nav routes, plan-key convention, simulator tags), or if the committed diagnose config no longer matches the generator

## Plan items

Tools save through `toolPlanItem(topic, …)` in `src/lib/planItems.js`. Items are keyed `tool:<slug>` and carry a `snapshot` of the tool's structured state, so the Plan can show it (for example the stakeholder cadence table), the tool can reopen it, and a JSON export can be imported back on another device.
