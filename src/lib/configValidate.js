// Runtime structural check, shared by the app (ConfigContext) and the
// build-time contract check (scripts/check-config.mjs).
export function validateConfig(cfg) {
  const errors = [];
  if (!Array.isArray(cfg.diagnose_logic?.modules) || cfg.diagnose_logic.modules.length !== 7)
    errors.push('diagnose_logic.modules must contain 7 modules');
  if (!Array.isArray(cfg.ui_base?.navigation?.items)) errors.push('ui_base.navigation.items missing');
  if (!cfg.ui_shared?.templates?.TPL_MIRRORED_ROLE_TOPIC_PAGE) errors.push('ui_shared.templates.TPL_MIRRORED_ROLE_TOPIC_PAGE missing');
  if (!Array.isArray(cfg.tools_topics?.topics)) errors.push('tools_topics.topics missing');
  if (!Array.isArray(cfg.coach_library?.items)) errors.push('coach_library.items missing');
  return errors;
}
