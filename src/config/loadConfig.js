// Configs are bundled into the app at build time, so nothing is fetched at
// runtime and the app works on any static host (GitHub Pages, Netlify, a
// subfolder, or straight from the dist/ folder).
import diagnose from '../data/01_diagnose_module_config.json';
import uiBase from '../data/02_ui_base_config.json';
import uiTools from '../data/03_ui_tools_and_scripts_config.json';
import uiShared from '../data/04_ui_shared_mirrored_template_config.json';
import toolsTopics from '../data/tools_topics_seed.json';
import coachLibrary from '../data/coach_library_seed.json';

function validate(cfg) {
  const problems = [];
  if (!cfg.ui.global_layout?.navigation?.items?.length) problems.push('02_ui_base_config.json has no navigation items');
  if (!cfg.ui.templates?.TPL_MIRRORED_ROLE_TOPIC_PAGE) problems.push('04_ui_shared_mirrored_template_config.json is missing TPL_MIRRORED_ROLE_TOPIC_PAGE');
  if (!Array.isArray(cfg.logic.diagnose?.modules)) problems.push('01_diagnose_module_config.json has no modules[]');
  if (!Array.isArray(cfg.content.toolsTopics?.topics)) problems.push('tools_topics_seed.json has no topics[]');
  if (!Array.isArray(cfg.content.coachLibrary?.items)) problems.push('coach_library_seed.json has no items[]');
  if (problems.length) throw new Error(problems.join('\n'));
}

export function loadConfig() {
  const cfg = {
    ui: {
      ...uiBase,
      templates: uiShared.templates || {},
      pages: [...(uiBase.pages || []), ...(uiTools.pages || [])],
      applies_to_routes: uiShared.applies_to_routes || [],
      route_bindings: uiShared.route_bindings || {},
    },
    logic: { diagnose },
    content: { toolsTopics, coachLibrary },
  };
  validate(cfg);
  return cfg;
}
