import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useConfig } from '../ConfigContext.jsx';
import { useAppState } from '../AppState.jsx';
import { matchesRegulate, searchCoach } from '../lib/coachSearch.js';
import { ROLE_LABELS } from '../lib/labels.js';
import { Card, FOCUS, PageHeader, SectionLabel } from '../components/ui.jsx';

function ResultCard({ item }) {
  return (
    <Card>
      <h2 className="font-bold text-slate-900">{item.title}</h2>
      <p className="mt-1 text-sm text-slate-700">{item.summary}</p>
      <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
        {item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className={`text-indigo-700 underline ${FOCUS}`}>Open source ↗<span className="sr-only"> (opens in new tab)</span></a>}
        <Link to={`/coach/${item.slug}`} className={`text-indigo-700 underline ${FOCUS}`}>Details →</Link>
      </div>
      {item.citations?.length > 0 && (
        <ul className="mt-3 space-y-0.5 text-xs text-slate-500">
          {item.citations.map((c) => <li key={c.url}>Source: <a href={c.url} target="_blank" rel="noreferrer" className={`underline ${FOCUS}`}>{c.title}</a></li>)}
        </ul>
      )}
    </Card>
  );
}

export default function CoachPage() {
  const { coach_library } = useConfig();
  const { state } = useAppState();
  const [query, setQuery] = useState('');
  const { results, closest, otherRole } = useMemo(() => searchCoach(coach_library.items, query, state.role), [coach_library, query, state.role]);
  const showRegulate = matchesRegulate(query);

  return (
    <div className="max-w-3xl">
      <PageHeader title="Mode A Coach" subtitle={`Search ${coach_library.items.length} sourced guides on leading and living through change. Every answer links to where it came from.`} />
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <label htmlFor="coach-search" className="sr-only">Search the coach library</label>
        <input id="coach-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. my team is pushing back, too much change, layoffs, new habits"
          className={`w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-3 text-sm shadow-sm ${FOCUS}`} />
      </div>
      <div className="mt-5 space-y-4" aria-live="polite">
        {showRegulate && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900" role="status">
            It sounds like a lot right now. A two-minute breathing reset can help before anything else.{' '}
            <Link to="/regulate" className={`font-semibold underline ${FOCUS}`}>Go to Regulate →</Link>
          </div>
        )}
        {results.length > 0 ? (
          results.map((item) => <ResultCard key={item.id} item={item} />)
        ) : otherRole.length === 0 && (
          <>
            <Card>
              <p className="font-semibold text-slate-900">No sourced match found.</p>
              <p className="mt-1 text-sm text-slate-700">Try a different word. These are the closest items:</p>
            </Card>
            <SectionLabel>Closest items</SectionLabel>
            {closest.map((item) => <ResultCard key={item.id} item={item} />)}
          </>
        )}
        {otherRole.length > 0 && (
          <>
            <SectionLabel>Also matching, written for {state.role === 'INDIVIDUAL' ? ROLE_LABELS.PEOPLE_LEADER : ROLE_LABELS.INDIVIDUAL}s</SectionLabel>
            {otherRole.map((item) => <ResultCard key={item.id} item={item} />)}
          </>
        )}
      </div>
    </div>
  );
}
