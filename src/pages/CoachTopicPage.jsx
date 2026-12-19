import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useConfig } from '../ConfigContext.jsx';
import { useAppState } from '../AppState.jsx';
import { ROLE_LABELS } from '../lib/labels.js';
import { BridgeBanner, Card, FOCUS, PageHeader, SectionLabel } from '../components/ui.jsx';

export default function CoachTopicPage() {
  const { topicSlug } = useParams();
  const { coach_library } = useConfig();
  const { state } = useAppState();
  const item = coach_library.items.find((i) => i.slug === topicSlug);
  const [announce, setAnnounce] = useState('');
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setAnnounce(`Showing framing for ${ROLE_LABELS[state.role]}.`);
  }, [state.role]);

  if (!item) {
    return (
      <Card className="max-w-xl">
        <p className="font-semibold text-slate-900">Topic not found.</p>
        <Link to="/coach" className={`mt-2 inline-block text-sm font-semibold text-indigo-700 underline ${FOCUS}`}>← Back to Coach</Link>
      </Card>
    );
  }

  return (
    <div className="max-w-3xl">
      <Link to="/coach" className={`mb-3 inline-block text-sm font-semibold text-indigo-700 ${FOCUS}`}>← Coach</Link>
      <BridgeBanner message={item.bridge_messages?.[state.role]} />
      <PageHeader title={item.title} subtitle={item.summary}>
        {item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className={`text-sm font-semibold text-indigo-700 underline ${FOCUS}`}>Open source ↗<span className="sr-only"> (opens in new tab)</span></a>}
      </PageHeader>
      <div className="sr-only" aria-live="polite">{announce}</div>
      <Card>
        <SectionLabel>For you as {ROLE_LABELS[state.role]}</SectionLabel>
        <p className="mt-2 text-sm text-slate-700">{item.role_specific_framing?.[state.role]}</p>
      </Card>
      {item.citations?.length > 0 && (
        <Card className="mt-5">
          <SectionLabel>Citations</SectionLabel>
          <ul className="mt-2 space-y-1 text-sm">
            {item.citations.map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer" className={`text-indigo-700 underline ${FOCUS}`}>{c.title}</a></li>)}
          </ul>
        </Card>
      )}
    </div>
  );
}
