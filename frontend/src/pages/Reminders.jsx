import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api, useLoad } from '../api';
import { NewReminderModal } from '../components/Forms';
import ReminderCard from '../components/ReminderCard';
import { Button, Empty, PageHeader, Spinner, cx } from '../components/ui';

const TABS = [['', 'Semua'], ['scheduled', 'Scheduled'], ['sent', 'Sent'], ['responded', 'Responded'], ['no_response', 'No Response']];
const RANK = { High: 1, Medium: 2, Low: 3 };

export default function Reminders() {
  const [status, setStatus] = useState('scheduled');
  const [form, setForm] = useState(false);
  const { data, loading, reload } = useLoad(() => api.get(`/reminders${status ? `?status=${status}` : ''}`), [status]);
  const rows = [...(data || [])].sort((a, b) => (RANK[a.priority_label] || 4) - (RANK[b.priority_label] || 4));
  return (
    <>
      <PageHeader title="Follow-up" sub="Scheduled → Sent → Responded / No Response"><Button onClick={() => setForm(true)}><Plus size={16} />Baru</Button></PageHeader>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {TABS.map(([v, l]) => (
          <button key={v} onClick={() => setStatus(v)} className={cx('shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold', status === v ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-600 ring-1 ring-neutral-200')}>{l}</button>
        ))}
      </div>
      {loading ? <Spinner /> : !rows.length ? <Empty>Tidak ada reminder pada status ini.</Empty> : (
        <div className="space-y-3">{rows.map((r) => <ReminderCard key={r.id} r={r} onChange={reload} />)}</div>
      )}
      {form && <NewReminderModal onClose={() => setForm(false)} onSaved={reload} />}
    </>
  );
}
