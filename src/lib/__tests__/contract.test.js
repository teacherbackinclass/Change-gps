import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { loadProject, checkContract, checkGenerator } from '../../../scripts/check-config.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const project = await loadProject(root);
const clone = (p) => ({ ...p, config: structuredClone(p.config), sources: { ...p.sources, tools: { ...p.sources.tools } } });

test('contract passes on the committed config and code', () => {
  assert.deepEqual(checkContract(project), []);
});
test('generator reproduces the committed diagnose config', () => {
  assert.deepEqual(checkGenerator(root), []);
});
test('catches an unknown tool_component', () => {
  const p = clone(project);
  p.config.tools_topics.topics[0].tool_component = 'TenMinuteScriptBulider';
  const errs = checkContract(p).join('\n');
  assert.match(errs, /has no file src\/pages\/tools\/TenMinuteScriptBulider\.jsx/);
  assert.match(errs, /not registered in ToolDetailPage/);
  assert.match(errs, /TenMinuteScriptBuilder\.jsx is not used/);
});
test('catches a missing citation url and a missing role key', () => {
  const p = clone(project);
  delete p.config.coach_library.items[0].citations[0].url;
  delete p.config.tools_topics.topics[1].bridge_messages.INDIVIDUAL;
  const errs = checkContract(p).join('\n');
  assert.match(errs, /citations\[0\]: url must be an https URL/);
  assert.match(errs, /bridge_messages\.INDIVIDUAL: missing/);
});
test('catches a renamed engine item id', () => {
  const p = clone(project);
  p.config.diagnose_logic.modules[0].items[0].id = 'ADKAR_AW1';
  const errs = checkContract(p).join('\n');
  assert.match(errs, /ADKAR_BARRIER\.ADKAR_A1 is read by the engine but missing/);
  assert.match(errs, /ADKAR_BARRIER\.ADKAR_AW1 is in config but the engine never reads it/);
});
test('catches a hard-coded tool plan key', () => {
  const p = clone(project);
  p.sources.tools.NextStepBuilder = "dispatch({ type: 'SAVE_PLAN_ITEM', item: { key: 'tool:next-step' } })";
  const errs = checkContract(p).join('\n');
  assert.match(errs, /NextStepBuilder hard-codes a "tool:" plan key/);
});
test('catches a nav path with no route', () => {
  const p = clone(project);
  p.config.ui_base.navigation.items[0].path = '/diagnosis';
  assert.match(checkContract(p).join('\n'), /path "\/diagnosis" has no <Route>/);
});
