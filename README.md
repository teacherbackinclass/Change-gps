# Change GPS

A navigation tool for people going through organizational change. It helps individuals and people leaders work out where they are in a change and what to do next. All scoring is deterministic: no AI, no accounts, no server.

**Live site:** https://teacherbackinclass.github.io/Change-gps/ (after the one-time setup below)

## What's in it

| Section | What it does |
|---|---|
| **Diagnose** | A 1-minute Quick Check, or a ~10-minute Full Read covering ADKAR, change load, clarity, Zones of Change, Bridges transition phase, and two optional sections. |
| **Change Map** | Shows where you are on the change curve, with guidance for each stage. You can drag the marker or tap a stage. |
| **Next Best Move** | One recommended action based on your biggest barrier. |
| **Tools & Scripts** | Ready-to-use scripts, plus five interactive tools: Ten-Minute Script Builder, Stakeholder Map, Focus & Influence Sort, Next Step Builder, and Reaction Profile. |
| **Regulate** | A 4-4-4-4 box-breathing timer. |
| **Simulator** | Practice scenarios, a role-play chat, and a curve simulation. |
| **Coach** | A searchable library of change frameworks and research, each with sources. |
| **Plan Builder** | Collects everything you saved. Export it as PDF or JSON. |

The **Individual / People Leader** toggle in the header switches every page between the two perspectives. Use the sliders button to change text size, turn on high contrast, or reduce motion.

## Privacy

Nothing leaves the browser. Your diagnosis and plan are only kept if you turn on **Profile Mode**, and even then they're stored only on that device. Display settings (text size, contrast, motion) are always remembered on the device.

## One-time setup: publish the site

1. On GitHub, open the repo, then go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. That's it. Every time `main` changes, the site rebuilds and goes live in about a minute. Check progress in the **Actions** tab.

## Editing content

All content lives in `src/data/` as JSON. You can edit it right on GitHub (open the file, click the pencil icon, then commit):

- `coach_library_seed.json`: Coach library items and their sources
- `tools_topics_seed.json`: tools and scripts
- `01_diagnose_module_config.json`: Diagnose questions and scoring rules
- `02_ui_base_config.json`: navigation and labels

If a JSON file has a mistake, the automatic tests catch it and the site doesn't update. The Actions tab shows what went wrong.

## Running it on your own computer

```bash
npm install
npm run dev      # opens at http://localhost:5173
npm test         # runs the scoring-engine tests
npm run build    # production build in dist/
```

Tech: React 18, Vite 5, Tailwind CSS 3, React Router 6 (hash routing, so it works on any static host).
