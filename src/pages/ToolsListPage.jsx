import { Link } from 'react-router-dom';
import { useConfig } from '../ConfigContext.jsx';
import { useAppState } from '../AppState.jsx';
import { Badge, FOCUS, PageHeader } from '../components/ui.jsx';

export default function ToolsListPage() {
  const { tools_topics, ui_tools } = useConfig();
  const { state } = useAppState();
  const barrier = state.currentDiagnosis?.input_echo.signals.barrier_tag;
  const fmt = ui_tools?.format_labels ?? {};
  return (
    <div className="max-w-5xl">
      <PageHeader title={ui_tools?.page?.title ?? 'Tools & Scripts'} subtitle={ui_tools?.page?.intro} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools_topics.topics.map((t) => {
          const fits = barrier && t.barrier_tags?.includes(barrier);
          return (
            <li key={t.id}>
              <Link to={`/tools/${t.slug}`} className={`flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm hover:border-indigo-300 hover:shadow ${fits ? 'border-indigo-300' : 'border-slate-200'} ${FOCUS}`}>
                <div className="flex flex-wrap gap-2">
                  <Badge className={t.format === 'INTERACTIVE' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'}>{fmt[t.format] ?? t.format}</Badge>
                  <Badge>{t.estimated_time}</Badge>
                  {fits && <Badge className="bg-teal-100 text-teal-800">Fits your barrier</Badge>}
                </div>
                <h2 className="mt-3 font-bold text-slate-900">{t.title}</h2>
                <p className="mt-1 text-sm text-slate-700">{t.subtitle}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
