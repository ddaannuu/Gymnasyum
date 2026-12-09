import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, useLoad } from '../api';
import { CustomerForm, NewReminderModal } from '../components/Forms';
import ReminderCard from '../components/ReminderCard';
import { Button, Card, PriorityBadge, SEGMENT, Spinner, fmtDateTime } from '../components/ui';

const ATT = { booked: 'Terdaftar', attended: 'Hadir', no_show: 'Tidak hadir', cancelled: 'Batal' };
const PROBA = { high: 'bg-rose-500', medium: 'bg-amber-400', low: 'bg-emerald-500' };

export default function CustomerDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [edit, setEdit] = useState(false);
  const [newR, setNewR] = useState(false);
  const { data: c, loading, error, reload } = useLoad(() => api.get(`/customers/${id}`), [id]);
  if (loading) return <Spinner />;
  if (error) return <p className="text-rose-600">{error}</p>;

  const f = c.features;
  const stats = [
    ['Hari sejak kunjungan', f.days_since_last_visit], ['Total hadir', f.attendance_count],
    ['Rasio no-show', `${Math.round(f.no_show_ratio * 100)}%`],
    ['Response rate', f.response_rate === null ? '-' : `${Math.round(f.response_rate * 100)}%`],
  ];
  const remove = async () => { if (confirm(`Hapus ${c.name}? Seluruh histori ikut terhapus.`)) { await api.del(`/customers/${id}`); nav('/customers'); } };

  return (
    <>
      <Link to="/customers" className="mb-3 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900"><ArrowLeft size={15} />Customer</Link>
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{c.name}</h1>
            <p className="text-sm text-neutral-500">{SEGMENT[c.segment]} · {c.phone} · {c.sessions_left} sesi tersisa</p>
            {c.notes && <p className="mt-2 text-sm text-neutral-600">{c.notes}</p>}
          </div>
          <PriorityBadge label={c.priority_label} />
        </div>
        {c.priority_proba && (
          <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-neutral-100" title="Probabilitas Low / Medium / High">
            {['low', 'medium', 'high'].map((k) => <div key={k} className={PROBA[k]} style={{ width: `${(c.priority_proba[k] || 0) * 100}%` }} />)}
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <Button variant="ghost" onClick={() => setEdit(true)}><Pencil size={14} />Ubah</Button>
          <Button variant="danger" onClick={remove}><Trash2 size={14} />Hapus</Button>
        </div>
      </Card>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, v]) => <Card key={k}><p className="text-xs font-semibold text-neutral-500">{k}</p><p className="mt-1 text-xl font-extrabold">{v}</p></Card>)}
      </div>

      <div className="mb-2 mt-6 flex items-center justify-between">
        <h2 className="font-bold">Reminder & follow-up</h2>
        <Button variant="soft" onClick={() => setNewR(true)}><Plus size={15} />Reminder</Button>
      </div>
      <div className="space-y-3">
        {c.reminders.length === 0 && <p className="text-sm text-neutral-400">Belum ada reminder.</p>}
        {c.reminders.map((r) => (
          <ReminderCard key={r.id} showCustomer={false} onChange={reload}
            r={{ ...r, customer_name: c.name, customer_phone: c.phone, priority_label: c.priority_label }} />
        ))}
      </div>

      <h2 className="mb-2 mt-6 font-bold">Histori kehadiran</h2>
      <Card className="divide-y divide-neutral-100 !p-0">
        {c.history.length === 0 && <p className="p-4 text-sm text-neutral-400">Belum ada histori.</p>}
        {c.history.map((h) => (
          <Link key={h.schedule_id} to={`/schedules/${h.schedule_id}`} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-neutral-50">
            <span><span className="font-semibold">{h.title}</span> <span className="text-neutral-400">· {fmtDateTime(h.starts_at)}</span></span>
            <span className="text-xs font-semibold text-neutral-500">{ATT[h.attendance]}</span>
          </Link>
        ))}
      </Card>

      {edit && <CustomerForm customer={c} onClose={() => setEdit(false)} onSaved={reload} />}
      {newR && <NewReminderModal customerId={c.id} onClose={() => setNewR(false)} onSaved={reload} />}
    </>
  );
}
