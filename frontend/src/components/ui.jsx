import { X } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');
export const SEGMENT = { ibu: 'Ibu-ibu', lansia: 'Lansia', umum: 'Umum' };

export const fmtDateTime = (iso) => iso
  ? new Date(iso).toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
  : '-';
export const toLocalInput = (iso) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
export const waLink = (phone, text = '') => {
  let n = String(phone).replace(/\D/g, '');
  if (n.startsWith('0')) n = '62' + n.slice(1);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
};

const PRIORITY = { High: 'bg-rose-100 text-rose-700', Medium: 'bg-amber-100 text-amber-700', Low: 'bg-emerald-100 text-emerald-700' };
export const PriorityBadge = ({ label }) => (
  <span className={cx('inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold', PRIORITY[label] || 'bg-neutral-100 text-neutral-500')}>
    {label ? `${label} Priority` : 'Belum dihitung'}
  </span>
);

const STATUS = {
  scheduled: ['Scheduled', 'bg-neutral-100 text-neutral-700'],
  sent: ['Sent', 'bg-sky-100 text-sky-700'],
  responded: ['Responded', 'bg-emerald-100 text-emerald-700'],
  no_response: ['No Response', 'bg-rose-100 text-rose-700'],
};
export const StatusBadge = ({ status }) => (
  <span className={cx('inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold', STATUS[status]?.[1])}>{STATUS[status]?.[0] || status}</span>
);

const VARIANT = {
  primary: 'bg-rose-600 text-white hover:bg-rose-700',
  soft: 'bg-rose-50 text-rose-700 hover:bg-rose-100',
  ghost: 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-50',
  danger: 'bg-white text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50',
};
export const Button = ({ variant = 'primary', className, ...p }) => (
  <button {...p} className={cx('inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50', VARIANT[variant], className)} />
);

export const inputCls = 'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100';
export const Field = ({ label, error, children }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-semibold text-neutral-600">{label}</span>
    {children}
    {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
  </label>
);

export const Card = ({ className, ...p }) => <div {...p} className={cx('rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-100', className)} />;

export function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={onClose}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 md:max-w-lg md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-neutral-100" aria-label="Tutup"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Spinner = () => <div className="py-10 text-center text-sm text-neutral-400">Memuat…</div>;
export const Empty = ({ children }) => <div className="rounded-2xl border border-dashed border-neutral-200 py-10 text-center text-sm text-neutral-400">{children}</div>;
export const ErrorBox = ({ children }) => children ? <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">{children}</div> : null;
export const PageHeader = ({ title, sub, children }) => (
  <div className="mb-5 flex items-start justify-between gap-3">
    <div><h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>{sub && <p className="mt-0.5 text-sm text-neutral-500">{sub}</p>}</div>
    <div className="flex shrink-0 gap-2">{children}</div>
  </div>
);
