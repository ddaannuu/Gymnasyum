import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, FileText, Trash2 } from 'lucide-react';
import { api, errMsg } from '../api';
import DraftModal from './DraftModal';
import { Button, Card, ErrorBox, PriorityBadge, StatusBadge, fmtDateTime } from './ui';

const NEXT = {
  scheduled: [['sent', 'Tandai terkirim', 'primary']],
  sent: [['responded', 'Responded', 'primary'], ['no_response', 'No Response', 'ghost']],
};

export default function ReminderCard({ r, onChange, showCustomer = true }) {
  const [draftOpen, setDraftOpen] = useState(false);
  const [error, setError] = useState('');

  const setStatus = async (status) => {
    try { setError(''); await api.patch(`/reminders/${r.id}/status`, { status }); onChange(); } catch (e) { setError(errMsg(e)); }
  };
  const remove = async () => { if (confirm('Hapus reminder ini?')) { await api.del(`/reminders/${r.id}`); onChange(); } };

  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {showCustomer && <Link to={`/customers/${r.customer_id}`} className="block truncate font-bold hover:text-rose-600">{r.customer_name}</Link>}
          <p className="mt-0.5 flex items-center gap-1 text-xs text-neutral-500"><CalendarDays size={13} />{r.schedule_title ? `${r.schedule_title} · ${fmtDateTime(r.schedule_starts_at)}` : 'Belum terhubung ke jadwal'}</p>
        </div>
        <div className="flex flex-col items-end gap-1">{showCustomer && <PriorityBadge label={r.priority_label} />}<StatusBadge status={r.status} /></div>
      </div>
      {r.draft && <p className="mt-3 line-clamp-3 rounded-xl bg-neutral-50 p-3 text-sm text-neutral-600">{r.draft}</p>}
      {r.draft_stale && <p className="mt-2 text-xs font-medium text-amber-700">Jadwal berubah — buat ulang draft.</p>}
      <ErrorBox>{error}</ErrorBox>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {r.status === 'scheduled' && <Button variant="soft" onClick={() => setDraftOpen(true)}><FileText size={15} />{r.draft ? 'Edit draft' : 'Buat draft'}</Button>}
        {r.status !== 'scheduled' && r.draft && <Button variant="ghost" onClick={() => setDraftOpen(true)}><FileText size={15} />Lihat draft</Button>}
        {(NEXT[r.status] || []).map(([s, label, v]) => <Button key={s} variant={v} onClick={() => setStatus(s)}>{label}</Button>)}
        <button onClick={remove} className="ml-auto rounded-full p-2 text-neutral-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Hapus"><Trash2 size={16} /></button>
      </div>
      {draftOpen && <DraftModal reminder={r} onClose={() => setDraftOpen(false)} onSaved={onChange} />}
    </Card>
  );
}
