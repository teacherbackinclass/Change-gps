# Change GPS

A change navigation tool for individuals and people leaders. Deterministic scoring (no AI) diagnoses where someone is in a change and recommends next actions.

## Run it

```bash
npm install
npm run dev      # local dev server
npm test             # unit tests (node:test): engine, contract check, guardrails, debrief, plan import, follow-up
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

## Saving and follow-up

Saving is off by default. Once there is a diagnosis or a plan item, a banner warns that a refresh will erase it and offers "Save on this device", and the browser asks before leaving the page. Removing or clearing plan items can be undone; turning saving off asks first. Plan items have a done checkbox (it sets `signals.action_completed`), tool check-in dates show as due or overdue with an .ics download, and the Diagnose page lists past diagnoses with the zone trend. Helpers live in `src/lib/planProgress.js`.

## Team View (no server)

Each person downloads a results-only summary file from the Plan page ("Download summary for my leader": barrier, zone, phase, capacity, clarity/confidence, response style, readiness and plan done counts, plus an optional name; no item answers, plan text or reflection). A leader loads the files at `/team` to see the combined picture and where to focus first. Files are read in the browser and kept in page memory only. A stable per-person `shareId` lets a newer file replace an older one. Groups under 3 get a warning that results may identify individuals. Logic lives in `src/lib/teamSummary.js`. Nav items can list `roles`; Team View shows for People Leaders only.

## Coach library

`public/content/coach_library_seed.json` holds the sourced guides behind Mode A Coach. Each has a `source_url`, citations, framing for both roles and lowercase `keywords` (the words people actually type, such as "pushback" or "layoffs"). Search in `src/lib/coachSearch.js` drops filler words, folds word endings ("resisting" meets "resists"), weights title and keyword hits above body text, and matches multi-word keywords as phrases. If a guide written for the other role matches better, it is offered under its own heading. `npm run check:config` checks the keywords are lowercase.

## Moving to another device (no server)

The Plan page's "Move to another device" card can show a QR code, copy a link, send the plan file through the phone's share sheet, or download it. The link is `/import#plan=v1.<deflate+base64url>`: the plan travels in the URL fragment, which browsers never send to a server, and `/import` decodes it on the other device, shows what's in it and asks before adding. The fragment is wiped from the address bar once read. Plans too long for a readable QR code (over `QR_MAX_URL`) fall back to the link or file. Logic lives in `src/lib/planTransfer.js`.

## Install and offline

`vite-plugin-pwa` makes the build installable and offline-capable: the service worker precaches the app and every config and content JSON file. It holds no user data. Updates never reload on their own; a banner offers "Reload" when a new version is ready (`src/components/AppUpdates.jsx`). Chrome, Edge and Android get an "Install app" button in the header; on iPhone and iPad it explains Share → Add to Home Screen. Icons in `public/` were rendered from `favicon.svg`.
