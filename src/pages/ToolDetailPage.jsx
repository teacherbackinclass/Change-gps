import { Link, useParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { useConfig } from '../ConfigContext.jsx';
import { useAppState } from '../AppState.jsx';
import { ROLE_LABELS } from '../lib/labels.js';
import { Badge, BridgeBanner, Card, FOCUS, PageHeader, SectionLabel } from '../components/ui.jsx';
import CopyButton from '../components/CopyButton.jsx';
import TenMinuteScriptBuilder from './tools/TenMinuteScriptBuilder.jsx';
import StakeholderMap from './tools/StakeholderMap.jsx';
import FocusInfluenceSort from './tools/FocusInfluenceSort.jsx';
import NextStepBuilder from './tools/NextStepBuilder.jsx';
import ReactionProfile from './tools/ReactionProfile.jsx';

const TOOL_COMPONENTS = { TenMinuteScriptBuilder, StakeholderMap, FocusInfluenceSort, NextStepBuilder, ReactionProfile };

export default function ToolDetailPage() {
  const { toolSlug } = useParams();
  const { tools_topics, ui_tools } = useConfig();
  const { state } = useAppState();
  const topic = tools_topics.topics.find((t) => t.slug === toolSlug);

  if (!topic) {
    return (
      <Card className="max-w-xl">
        <p className="font-semibold text-slate-900">Tool not found.</p>
        <Link to="/tools" className={`mt-2 inline-block text-sm font-semibold text-indigo-700 underline ${FOCUS}`}>← Back to Tools</Link>
      </Card>
    );
  }

  const role = state.role;
  const Tool = topic.tool_component ? TOOL_COMPONENTS[topic.tool_component] : null;
  const actions = topic.role_specific_actions?.[role] ?? [];
  const scripts = topic.scripts?.[role] ?? [];
  const fmt = ui_tools?.format_labels ?? {};

  return (
    <div className="max-w-3xl">
      <Link to="/tools" className={`mb-3 inline-block text-sm font-semibold text-indigo-700 ${FOCUS}`}>← Tools & Scripts</Link>
      <BridgeBanner message={topic.bridge_messages?.[role]} />
      <PageHeader title={topic.title} subtitle={topic.subtitle}>
        <div className="flex gap-2">
          <Badge>{topic.estimated_time}</Badge>
          <Badge className={topic.format === 'INTERACTIVE' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'}>{fmt[topic.format] ?? topic.format}</Badge>
        </div>
      </PageHeader>

      {topic.role_specific_framing?.[role] && (
        <Card className="mb-5" aria-live="polite">
          <SectionLabel>For you as {ROLE_LABELS[role]}</SectionLabel>
          <p className="mt-1 text-sm text-slate-700">{topic.role_specific_framing[role]}</p>
        </Card>
      )}

      {Tool ? (
        <Tool key={topic.slug} topic={topic} />
      ) : (
        <>
          {actions.length > 0 && (
            <Card className="mb-5">
              <SectionLabel>Do this</SectionLabel>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">{actions.map((a) => <li key={a}>{a}</li>)}</ol>
            </Card>
          )}
          {scripts.length > 0 && (
            <Card className="mb-5">
              <SectionLabel>What to say</SectionLabel>
              <ul className="mt-3 space-y-3">
                {scripts.map((s) => (
                  <li key={s} className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3">
                    <p className="text-sm italic text-slate-800">“{s}”</p>
                    <CopyButton text={s} label={ui_tools?.page?.copy_button_label} copiedLabel={ui_tools?.page?.copied_label} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}

      {topic.assets?.length > 0 && (
        <Card className="mt-5">
          <SectionLabel>Templates & assets</SectionLabel>
          <ul className="mt-2 space-y-2 text-sm text-slate-700">
            {topic.assets.map((a) => (
              <li key={a.title} className="flex items-center gap-2"><FileText className="h-4 w-4 text-slate-400" aria-hidden="true" />{a.title}<Badge>{a.type}</Badge></li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">Use Plan Builder → Export PDF to print what you save here.</p>
        </Card>
      )}
    </div>
  );
}
