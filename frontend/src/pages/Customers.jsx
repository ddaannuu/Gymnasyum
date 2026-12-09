import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, RefreshCw, Search } from 'lucide-react';
import { api, useLoad } from '../api';
import { CustomerForm } from '../components/Forms';
import { Button, Empty, PageHeader, PriorityBadge, SEGMENT, Spinner, cx, inputCls } from '../components/ui';

export default function Customers() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('priority');
  const [form, setForm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const priority = params.get('priority') || '';
  const { data, loading, reload } = useLoad(
    () => api.get(`/customers?sort=${sort}&q=${encodeURIComponent(q)}${priority ? `&priority=${priority}` : ''}`), [q, sort, priority]);

  // Saat daftar prioritas dibuka, hitung ulang lewat /predict lalu muat ulang
  const refresh = async () => { setRefreshing(true); try { await api.post('/customers/refresh-priority'); await reload(); } finally { setRefreshing(false); } };
  useEffect(() => { refresh(); }, []); // eslint-disable-line

  return (
    <>
      <PageHeader title="Customer" sub="Diurutkan berdasarkan prioritas follow-up">
        <Button variant="ghost" onClick={refresh} disabled={refreshing} aria-label="Hitung ulang prioritas"><RefreshCw size={15} className={cx(refreshing && 'animate-spin')} /></Button>
        <Button onClick={() => setForm(true)}><Plus size={16} />Baru</Button>
      </PageHeader>
      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-3 text-neutral-400" />
          <input className={cx(inputCls, 'pl-10')} placeholder="Cari nama atau nomor…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={cx(inputCls, 'w-auto')} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="priority">Prioritas</option><option value="name">Nama</option><option value="last_visit">Terlama tidak hadir</option>
        </select>
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {['', 'High', 'Medium', 'Low'].map((p) => (
          <button key={p} onClick={() => setParams(p ? { priority: p } : {})}
            className={cx('shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold', priority === p ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-600 ring-1 ring-neutral-200')}>
            {p || 'Semua'}
          </button>
        ))}
      </div>
      {loading ? <Spinner /> : !data?.length ? <Empty>Belum ada customer yang cocok.</Empty> : (
        <div className="space-y-2">
          {data.map((c) => (
            <Link key={c.id} to={`/customers/${c.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-neutral-100 hover:ring-rose-200">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-50 font-bold text-rose-600">{c.name[0]}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{c.name}</p>
                <p className="truncate text-xs text-neutral-500">{SEGMENT[c.segment]} · {c.sessions_left} sesi tersisa · {c.phone}</p>
              </div>
              <PriorityBadge label={c.priority_label} />
            </Link>
          ))}
        </div>
      )}
      {form && <CustomerForm onClose={() => setForm(false)} onSaved={reload} />}
    </>
  );
}
