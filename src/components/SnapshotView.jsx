import { Link } from 'react-router-dom';
import { FOCUS } from './ui.jsx';

const cap = (s) => (typeof s === 'string' && s ? s.charAt(0) + s.slice(1).toLowerCase() : '');
const BUCKET_LABELS = { CONTROL: 'I control', INFLUENCE: 'I can influence', HELP: 'I need help with this' };

function StakeholderTable({ data }) {
  const rows = Array.isArray(data?.stakeholders) ? data.stakeholders : [];
  if (!rows.length) return null;
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Stakeholders and engagement cadence</caption>
        <thead className="text-xs uppercase tracking-wide text-slate-500">
          <tr><th scope="col" className="py-1 pr-3">Who</th><th scope="col" className="py-1 pr-3">Influence</th><th scope="col" className="py-1 pr-3">Support</th><th scope="col" className="py-1">Cadence</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {rows.map((r, i) => (
            <tr key={i}>
              <th scope="row" className="py-1.5 pr-3 font-semibold text-slate-900">{r.name}{r.access ? <span className="block text-xs font-normal text-slate-500">via {r.access}</span> : null}</th>
              <td className="py-1.5 pr-3">{cap(r.influence)}</td>
              <td className="py-1.5 pr-3">{cap(r.support)}</td>
              <td className="py-1.5">{r.cadence}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Buckets({ data }) {
  const b = data?.buckets ?? {};
  return (
    <div className="mt-3 space-y-2 text-sm text-slate-700">
      {data?.action && <p><span className="font-semibold text-slate-900">Action I control:</span> {data.action}</p>}
      {data?.need && <p><span className="font-semibold text-slate-900">Help I need:</span> {data.need}</p>}
      <dl className="grid gap-2 sm:grid-cols-3">
        {Object.entries(BUCKET_LABELS).map(([id, lbl]) => (
          <div key={id} className="rounded-lg bg-slate-50 p-2">
            <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">{lbl}</dt>
            <dd><ul className="list-disc pl-4">{(Array.isArray(b[id]) ? b[id] : []).map((t, i) => <li key={i}>{t}</li>)}</ul></dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const RICH = { StakeholderMap: StakeholderTable, FocusInfluenceSort: Buckets };

/** True when this item has a structured view that replaces its flat steps. */
export function hasRichView(item) {
  return !!(item.snapshot && RICH[item.snapshot.tool]);
}

export default function SnapshotView({ item }) {
  const snap = item.snapshot;
  if (!snap) return null;
  const View = RICH[snap.tool];
  return (
    <>
      {View && <View data={snap.data} />}
      {snap.slug && (
        <Link to={`/tools/${snap.slug}`} className={`no-print mt-3 inline-block text-sm font-semibold text-indigo-700 underline ${FOCUS}`}>
          Reopen in tool
        </Link>
      )}
    </>
  );
}
