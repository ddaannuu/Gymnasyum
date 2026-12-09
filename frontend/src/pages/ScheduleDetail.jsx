import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, UserPlus, X } from 'lucide-react';
import { api, errMsg, useLoad } from '../api';
import { ScheduleForm } from '../components/Forms';
import ReminderCard from '../components/ReminderCard';
import { Button, Card, ErrorBox, PriorityBadge, Spinner, fmtDateTime, inputCls } from '../components/ui';

const ATT = { booked: 'Terdaftar', attended: 'Hadir', no_show: 'Tidak hadir', cancelled: 'Batal' };
const RANK = { High: 1, Medium: 2, Low: 3 };

export default function ScheduleDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [edit, setEdit] = useState(false);
  const [pick, setPick] = useState('');
  const [error, setError] = useState('');
  const sch = useLoad(() => api.get(`/schedules/${id}`), [id]);
  const rem = useLoad(() => api.get(`/reminders?schedule_id=${id}`), [id]);
  const all = useLoad(() => api.get('/customers?sort=name'));
  const reloadAll = () => { sch.reload(); rem.reload(); };

  if (sch.loading) return <Spinner />;
  if (sch.error) return <p className="text-rose-600">{sch.error}</p>;
  const s = sch.data;
  const joined = new Set(s.attendees.map((a) => a.id));
  const act = async (fn) => { try { setError(''); await fn(); reloadAll(); } catch (e) { setError(errMsg(e)); } };
  const reminders = [...(rem.data || [])].sort((a, b) => (RANK[a.priority_label] || 4) - (RANK[b.priority_label] || 4));

  return (
    <>
      <Link to="/schedules" className="mb-3 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900"><ArrowLeft size={15} />Jadwal</Link>
      <Card>
        <h1 className="text-2xl font-extrabold tracking-tight">{s.title}</h1>
        <p className="text-sm text-neutral-500">{fmtDateTime(s.starts_at)} · {s.class_type === 'private' ? 'Private' : 'Group class'} · kapasitas {s.capacity}</p>
        <div className="mt-4 flex gap-2">
          <Button variant="ghost" onClick={() => setEdit(true)}><Pencil size={14} />Ubah / reschedule</Button>
          <Button variant="danger" onClick={async () => { if (confirm('Hapus jadwal ini?')) { await api.del(`/schedules/${id}`); nav('/schedules'); } }}><Trash2 size={14} />Hapus</Button>
        </div>
      </Card>

      <h2 className="mb-2 mt-6 font-bold">Peserta ({s.attendees.length})</h2>
      <div className="mb-3 flex gap-2">
        <select className={inputCls} value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Tambah customer…</option>
          {all.data?.filter((c) => !joined.has(c.id)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Button disabled={!pick} onClick={() => act(async () => { await api.post(`/schedules/${id}/attendees`, { customer_id: pick }); setPick(''); })}><UserPlus size={15} /></Button>
      </div>
      <ErrorBox>{error}</ErrorBox>
      <Card className="mt-2 divide-y divide-neutral-100 !p-0">
        {s.attendees.length === 0 && <p className="p-4 text-sm text-neutral-400">Belum ada peserta.</p>}
        {s.attendees.map((a) => (
          <div key={a.id} className="flex items-center gap-2 px-4 py-3">
            <Link to={`/customers/${a.id}`} className="min-w-0 flex-1 truncate font-semibold hover:text-rose-600">{a.name}</Link>
            <PriorityBadge label={a.priority_label} />
            <select className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs" value={a.attendance}
              onChange={(e) => act(() => api.patch(`/schedules/${id}/attendees/${a.id}`, { attendance: e.target.value }))}>
              {Object.entries(ATT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button onClick={() => act(() => api.del(`/schedules/${id}/attendees/${a.id}`))} className="rounded-full p-1.5 text-neutral-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Keluarkan"><X size={15} /></button>
          </div>
        ))}
      </Card>

      <h2 className="mb-2 mt-6 font-bold">Reminder jadwal ini</h2>
      <div className="space-y-3">
        {reminders.length === 0 && <p className="text-sm text-neutral-400">Reminder dibuat otomatis saat customer ditambahkan.</p>}
        {reminders.map((r) => <ReminderCard key={r.id} r={r} onChange={reloadAll} />)}
      </div>
      {edit && <ScheduleForm schedule={s} onClose={() => setEdit(false)} onSaved={reloadAll} />}
    </>
  );
}
