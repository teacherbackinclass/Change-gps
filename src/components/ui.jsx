import { Link } from 'react-router-dom';

export const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1';

export function Card({ className = '', children, ...rest }) {
  return <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm print-card ${className}`} {...rest}>{children}</section>;
}

export function SectionLabel({ children, as: Tag = 'p', className = '' }) {
  return <Tag className={`text-xs font-bold uppercase tracking-widest text-slate-400 ${className}`}>{children}</Tag>;
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-700">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

const VARIANTS = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-300',
  secondary: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:text-slate-400',
  ghost: 'text-slate-700 hover:bg-slate-100 disabled:text-slate-400',
  danger: 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50',
};

export function Button({ variant = 'primary', className = '', type = 'button', ...rest }) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${FOCUS} ${className}`}
      {...rest}
    />
  );
}

export function LinkButton({ to, variant = 'secondary', className = '', ...rest }) {
  return <Link to={to} className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${VARIANTS[variant]} ${FOCUS} ${className}`} {...rest} />;
}

export function Badge({ className = 'bg-slate-100 text-slate-700', children }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

const ROUTE_BANNERS = {
  REGULATE_FIRST: {
    cls: 'border-rose-200 bg-rose-50 text-rose-900',
    title: 'Regulate first',
    body: 'Your load is high right now. Steady yourself before taking on anything new.',
    link: { to: '/regulate', label: 'Go to Regulate' },
  },
  MICRO_MOVE_ONLY: {
    cls: 'border-amber-200 bg-amber-50 text-amber-900',
    title: 'Micro-moves only',
    body: 'Capacity is stretched. Keep the next step small: 15 minutes or less.',
  },
};

export function RouteHintBanner({ hint }) {
  const b = ROUTE_BANNERS[hint];
  if (!b) return null;
  return (
    <div className={`mb-5 rounded-2xl border p-4 text-sm ${b.cls}`} role="status">
      <p className="font-bold">{b.title}</p>
      <p className="mt-1">{b.body}</p>
      {b.link && <Link to={b.link.to} className={`mt-2 inline-block font-semibold underline ${FOCUS}`}>{b.link.label} →</Link>}
    </div>
  );
}

export function BridgeBanner({ message }) {
  if (!message) return null;
  return <div className="mb-5 rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">{message}</div>;
}

export function SavedNote({ show, children = 'Saved to your plan.' }) {
  return <p className="text-sm text-teal-700" aria-live="polite">{show ? children : ''}</p>;
}
