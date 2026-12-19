#!/usr/bin/env node
// Build-time config-to-code contract check.
//
// The app is driven by JSON in public/, but the code makes assumptions about
// that JSON: which tool components exist, which item ids the scoring engine
// reads, which role keys every topic carries, which citation fields the Coach
// pages render. This script fails the build when the two drift apart.
//
//   npm run check:config        (also runs automatically before `npm run build`)

import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const ROLES = ['INDIVIDUAL', 'PEOPLE_LEADER'];
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MANIFEST_KEYS = ['ui_base', 'ui_tools', 'ui_shared', 'diagnose_logic', 'tools_topics', 'coach_library'];
const TEMPLATE_SECTIONS = ['bridge_banner', 'header', 'role_framing', 'actions', 'scripts', 'assets', 'citations'];
const ITEM_TYPES = ['LIKERT_0_4', 'FORCED_CHOICE_1_4'];

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const isHttps = (u) => typeof u === 'string' && /^https:\/\/[^\s]+$/.test(u);
const nonEmpty = (s) => typeof s === 'string' && s.trim().length > 0;

/** Load everything the check needs from a project root. */
export async function loadProject(root) {
  const pub = join(root, 'public');
  const manifest = readJson(join(pub, 'configs', 'manifest.json'));
  const config = {};
  const missingFiles = [];
  for (const [key, path] of Object.entries(manifest.files ?? {})) {
    const file = join(pub, path.replace(/^\//, ''));
    if (existsSync(file)) config[key] = readJson(file);
    else missingFiles.push(`${key} → ${path}`);
  }
  const src = (p) => readFileSync(join(root, 'src', p), 'utf8');
  const imp = (p) => import(pathToFileURL(join(root, 'src', p)).href);
  const toolsDir = join(root, 'src', 'pages', 'tools');
  const toolFiles = readdirSync(toolsDir).filter((f) => f.endsWith('.jsx'));
  return {
    root,
    manifest,
    missingFiles,
    config,
    sources: {
      toolDetailPage: src('pages/ToolDetailPage.jsx'),
      appShell: src('AppShell.jsx'),
      tools: Object.fromEntries(toolFiles.map((f) => [f.replace(/\.jsx$/, ''), readFileSync(join(toolsDir, f), 'utf8')])),
    },
    modules: {
      engine: await imp('lib/diagnoseEngine.js'),
      validate: await imp('lib/configValidate.js'),
      moves: await imp('data/moves.js'),
      mapGuidance: await imp('data/mapGuidance.js'),
      changeCurve: await imp('lib/changeCurve.js'),
      simulator: await imp('data/simulator.js'),
    },
  };
}

function rolesPresent(obj, where, errors, { allowMissing = false } = {}) {
  if (obj === undefined && allowMissing) return;
  if (!obj || typeof obj !== 'object') { errors.push(`${where}: missing`); return; }
  for (const r of ROLES) if (!nonEmpty(obj[r]) && !(Array.isArray(obj[r]) && obj[r].length)) errors.push(`${where}.${r}: missing or empty`);
}

function unique(list, field, where, errors) {
  const seen = new Set();
  for (const x of list) {
    const v = x?.[field];
    if (seen.has(v)) errors.push(`${where}: duplicate ${field} "${v}"`);
    seen.add(v);
  }
}

/** Run every check. Returns a list of human-readable errors (empty = pass). */
export function checkContract(project) {
  const errors = [];
  const { config, sources, modules, manifest } = project;
  const E = modules.engine.ENGINE_CONTRACT;
  const ADKAR = E.adkar_tags;

  // ── Manifest ──────────────────────────────────────────────────────────────
  for (const f of project.missingFiles) errors.push(`manifest: file not found: ${f}`);
  for (const k of MANIFEST_KEYS) if (!manifest.files?.[k]) errors.push(`manifest: missing "${k}"`);
  for (const e of modules.validate.validateConfig(config)) errors.push(`runtime validator: ${e}`);

  // ── Diagnose config ↔ scoring engine ─────────────────────────────────────
  const dl = config.diagnose_logic ?? {};
  const mods = Object.fromEntries((dl.modules ?? []).map((m) => [m.id, m]));
  for (const [modId, ids] of Object.entries(E.modules)) {
    const mod = mods[modId];
    if (!mod) { errors.push(`diagnose: module ${modId} is read by the engine but missing from config`); continue; }
    const cfgIds = (mod.items ?? []).map((i) => i.id);
    for (const id of ids) if (!cfgIds.includes(id)) errors.push(`diagnose: ${modId}.${id} is read by the engine but missing from config`);
    for (const id of cfgIds) if (!ids.includes(id)) errors.push(`diagnose: ${modId}.${id} is in config but the engine never reads it`);
    unique(mod.items ?? [], 'id', `diagnose ${modId}`, errors);
    for (const it of mod.items ?? []) {
      if (!ITEM_TYPES.includes(it.type)) errors.push(`diagnose: ${modId}.${it.id} has unknown type "${it.type}"`);
      if (!nonEmpty(it.text)) errors.push(`diagnose: ${modId}.${it.id} has no text`);
      if (it.type === 'FORCED_CHOICE_1_4') {
        const vals = (it.options ?? []).map((o) => o.value).sort();
        if (!isDeepStrictEqual(vals, [...E.persona_values].sort())) errors.push(`diagnose: ${modId}.${it.id} options must have values ${E.persona_values.join(',')}`);
      }
    }
    const reversed = (mod.items ?? []).filter((i) => i.reverse_scored).map((i) => i.id).sort();
    const expected = [...(E.reverse_scored[modId] ?? [])].sort();
    if (!isDeepStrictEqual(reversed, expected)) errors.push(`diagnose: ${modId} reverse_scored items [${reversed}] do not match engine [${expected}]`);
  }
  for (const id of Object.keys(mods)) if (!E.modules[id]) errors.push(`diagnose: module ${id} is in config but the engine has no scorer for it`);
  const qc = Object.fromEntries((dl.quick_check?.items ?? []).map((i) => [i.id, i]));
  for (const [id, values] of Object.entries(E.quick_check)) {
    if (!qc[id]) { errors.push(`quick_check: ${id} missing`); continue; }
    const got = (qc[id].options ?? []).map((o) => o.value).sort();
    if (!isDeepStrictEqual(got, [...values].sort())) errors.push(`quick_check: ${id} option values [${got}] do not match engine [${[...values].sort()}]`);
  }

  // ── Tools topics ↔ tool components ───────────────────────────────────────
  const topics = config.tools_topics?.topics ?? [];
  const formats = Object.keys(config.ui_tools?.format_labels ?? {});
  const registered = [...(sources.toolDetailPage.match(/const TOOL_COMPONENTS = \{([^}]*)\}/)?.[1] ?? '').matchAll(/\b([A-Z][A-Za-z0-9]+)\b/g)].map((m) => m[1]);
  const componentFiles = Object.keys(sources.tools).filter((n) => /^[A-Z]/.test(n));
  unique(topics, 'id', 'tools_topics', errors);
  unique(topics, 'slug', 'tools_topics', errors);
  const usedComponents = new Set();
  for (const t of topics) {
    const at = `tools_topics[${t.id ?? t.slug}]`;
    if (!SLUG_RE.test(t.slug ?? '')) errors.push(`${at}: slug "${t.slug}" is not kebab-case`);
    if (!nonEmpty(t.title)) errors.push(`${at}: title missing`);
    if (!formats.includes(t.format)) errors.push(`${at}: format "${t.format}" has no label in ui_tools.format_labels`);
    for (const b of t.barrier_tags ?? []) if (!ADKAR.includes(b)) errors.push(`${at}: barrier_tag "${b}" is not an ADKAR area`);
    rolesPresent(t.bridge_messages, `${at}.bridge_messages`, errors);
    rolesPresent(t.role_specific_framing, `${at}.role_specific_framing`, errors);
    if (t.format === 'INTERACTIVE') {
      const c = t.tool_component;
      if (!c) errors.push(`${at}: INTERACTIVE topic has no tool_component`);
      else {
        usedComponents.add(c);
        if (!sources.tools[c]) errors.push(`${at}: tool_component "${c}" has no file src/pages/tools/${c}.jsx`);
        if (!registered.includes(c)) errors.push(`${at}: tool_component "${c}" is not registered in ToolDetailPage TOOL_COMPONENTS`);
      }
    } else {
      if (t.tool_component) errors.push(`${at}: non-interactive topic should not set tool_component`);
      rolesPresent(t.role_specific_actions, `${at}.role_specific_actions`, errors);
      rolesPresent(t.scripts, `${at}.scripts`, errors);
    }
  }
  for (const c of componentFiles) if (!usedComponents.has(c)) errors.push(`tools: src/pages/tools/${c}.jsx is not used by any topic's tool_component`);
  for (const c of registered) if (!usedComponents.has(c)) errors.push(`tools: ${c} is registered in ToolDetailPage but no topic uses it`);
  // Plan-key convention: tools save through toolPlanItem(topic, …), which keys
  // items as tool:<slug>. Hard-coded keys drift from slugs.
  for (const c of usedComponents) {
    const code = sources.tools[c];
    if (!code) continue;
    if (/key:\s*['"`]tool:/.test(code)) errors.push(`tools: ${c} hard-codes a "tool:" plan key; use toolPlanItem(topic, …)`);
    if (/SAVE_PLAN_ITEM/.test(code) && !/toolPlanItem\(\s*topic/.test(code)) errors.push(`tools: ${c} saves to the plan without toolPlanItem(topic, …)`);
  }

  // ── Coach library ────────────────────────────────────────────────────────
  const coach = config.coach_library?.items ?? [];
  unique(coach, 'id', 'coach_library', errors);
  unique(coach, 'slug', 'coach_library', errors);
  for (const c of coach) {
    const at = `coach_library[${c.id ?? c.slug}]`;
    if (!SLUG_RE.test(c.slug ?? '')) errors.push(`${at}: slug "${c.slug}" is not kebab-case`);
    if (!nonEmpty(c.title)) errors.push(`${at}: title missing`);
    if (!nonEmpty(c.summary)) errors.push(`${at}: summary missing`);
    if (!isHttps(c.source_url)) errors.push(`${at}: source_url must be an https URL`);
    if (!Array.isArray(c.citations) || !c.citations.length) errors.push(`${at}: needs at least one citation`);
    for (const [i, cit] of (c.citations ?? []).entries()) {
      if (!nonEmpty(cit?.title)) errors.push(`${at}.citations[${i}]: title missing`);
      if (!isHttps(cit?.url)) errors.push(`${at}.citations[${i}]: url must be an https URL`);
    }
    for (const tag of c.role_tags ?? []) if (![...ROLES, 'BOTH'].includes(tag)) errors.push(`${at}: unknown role_tag "${tag}"`);
    rolesPresent(c.bridge_messages, `${at}.bridge_messages`, errors);
    rolesPresent(c.role_specific_framing, `${at}.role_specific_framing`, errors);
    if (c.keywords !== undefined && (!Array.isArray(c.keywords) || c.keywords.some((k) => !nonEmpty(k) || k !== k.toLowerCase()))) {
      errors.push(`${at}: keywords must be a list of lowercase search terms`);
    }
  }

  // ── UI base ↔ routes and icons ───────────────────────────────────────────
  const routes = [...sources.appShell.matchAll(/<Route path="([^"]+)"/g)].map((m) => m[1]);
  const icons = [...(sources.appShell.match(/const ICONS = \{([^}]*)\}/)?.[1] ?? '').matchAll(/'?([a-z-]+)'?\s*:/g)].map((m) => m[1]);
  const nav = config.ui_base?.navigation?.items ?? [];
  unique(nav, 'id', 'ui_base.navigation', errors);
  for (const n of nav) {
    if (!routes.includes(n.path)) errors.push(`ui_base.navigation[${n.id}]: path "${n.path}" has no <Route> in AppShell`);
    if (!icons.includes(n.icon)) errors.push(`ui_base.navigation[${n.id}]: icon "${n.icon}" is not in AppShell ICONS`);
    if (n.roles !== undefined && (!Array.isArray(n.roles) || !n.roles.length || n.roles.some((r) => !ROLES.includes(r)))) {
      errors.push(`ui_base.navigation[${n.id}]: roles must be a non-empty list of ${ROLES.join(', ')}`);
    }
  }
  const roleOpts = (config.ui_base?.role_toggle?.options ?? []).map((o) => o.value).sort();
  if (!isDeepStrictEqual(roleOpts, [...ROLES].sort())) errors.push(`ui_base.role_toggle: options must be ${ROLES.join(', ')}`);
  for (const s of config.ui_shared?.templates?.TPL_MIRRORED_ROLE_TOPIC_PAGE?.sections ?? []) {
    if (!TEMPLATE_SECTIONS.includes(s)) errors.push(`ui_shared: unknown template section "${s}"`);
  }

  // ── src/data coverage ────────────────────────────────────────────────────
  const { MOVES } = modules.moves;
  for (const tag of ADKAR) {
    const m = MOVES[tag];
    if (!m) { errors.push(`data/moves: no move for ${tag}`); continue; }
    if (!nonEmpty(m.title) || !Array.isArray(m.steps) || !m.steps.length) errors.push(`data/moves: ${tag} needs a title and steps`);
    rolesPresent(m.role_framing, `data/moves.${tag}.role_framing`, errors);
  }
  const { MAP_GUIDANCE } = modules.mapGuidance;
  for (const st of modules.changeCurve.STAGES) {
    for (const r of ROLES) {
      const g = MAP_GUIDANCE[st.id]?.[r];
      if (!g || !nonEmpty(g.helps) || !nonEmpty(g.move) || !Array.isArray(g.supports)) errors.push(`data/mapGuidance: ${st.id}.${r} needs helps, move and supports`);
    }
  }
  const { SCENARIOS, CURVE_DECISIONS } = modules.simulator;
  unique(SCENARIOS, 'id', 'data/simulator scenarios', errors);
  for (const sc of SCENARIOS) {
    if (!SLUG_RE.test(sc.id)) errors.push(`data/simulator: scenario id "${sc.id}" is not kebab-case (used in plan keys)`);
    rolesPresent(sc.setup, `data/simulator.${sc.id}.setup`, errors);
    for (const c of sc.choices) {
      const at = `data/simulator.${sc.id}.${c.id}`;
      if (![1, 2, 4].includes(c.score)) errors.push(`${at}: score must be 1, 2 or 4`);
      if (!ADKAR.includes(c.targets)) errors.push(`${at}: targets "${c.targets}" is not an ADKAR area`);
      if (typeof c.pressure !== 'boolean') errors.push(`${at}: pressure must be true or false`);
      rolesPresent(c.label, `${at}.label`, errors);
      rolesPresent(c.feedback, `${at}.feedback`, errors);
    }
  }
  for (const [i, d] of CURVE_DECISIONS.entries()) {
    for (const o of d.options) {
      const at = `data/simulator.CURVE_DECISIONS[${i}] "${o.label}"`;
      if (!ADKAR.includes(o.targets)) errors.push(`${at}: targets "${o.targets}" is not an ADKAR area`);
      if (typeof o.pressure !== 'boolean') errors.push(`${at}: pressure must be true or false`);
    }
  }

  return errors;
}

/** The generator script must reproduce the committed diagnose config exactly. */
export function checkGenerator(root) {
  const dir = mkdtempSync(join(tmpdir(), 'cgps-'));
  try {
    const out = join(dir, 'diagnose.json');
    execFileSync(process.execPath, [join(root, 'scripts', 'gen-diagnose-config.mjs'), out]);
    const generated = readJson(out);
    const committed = readJson(join(root, 'public', 'configs', '01_diagnose_module_config.json'));
    return isDeepStrictEqual(generated, committed)
      ? []
      : ['diagnose: public/configs/01_diagnose_module_config.json differs from scripts/gen-diagnose-config.mjs output. Regenerate it with: node scripts/gen-diagnose-config.mjs public/configs/01_diagnose_module_config.json'];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const project = await loadProject(root);
  const errors = [...checkContract(project), ...checkGenerator(root)];
  if (errors.length) {
    console.error(`Config contract check failed (${errors.length}):`);
    for (const e of errors) console.error(`  ✗ ${e}`);
    process.exit(1);
  }
  console.log('Config contract check passed.');
}
