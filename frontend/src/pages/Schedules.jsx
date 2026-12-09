import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api, useLoad } from '../api';
import { ScheduleForm } from '../components/Forms';
import { Button, Empty, PageHeader, Spinner, cx, fmtDateTime } from '../components/ui';

export default function Schedules() {
  const [upcoming, setUpcoming] = useState(true);
  const [form, setForm] = useState(false);
  const { data, loading, reload } = useLoad(() => api.get(`/schedules?upcoming=${upcoming}`), [upcoming]);
  return (
    <>
      <PageHeader title="Jadwal" sub="Group class dan sesi private"><Button onClick={() => setForm(true)}><Plus size={16} />Baru</Button></PageHeader>
      <div className="mb-4 flex gap-2">
        {[[true, 'Mendatang'], [false, 'Semua']].map(([v, l]) => (
          <button key={l} onClick={() => setUpcoming(v)} className={cx('rounded-full px-4 py-1.5 text-sm font-semibold', upcoming === v ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-600 ring-1 ring-neutral-200')}>{l}</button>
        ))}
      </div>
      {loading ? <Spinner /> : !data?.length ? <Empty>Belum ada jadwal.</Empty> : (
        <div className="space-y-2">
          {data.map((s) => (
            <Link key={s.id} to={`/schedules/${s.id}`} className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-100 hover:ring-rose-200">
              <div><p className="font-bold">{s.title}</p><p className="text-xs text-neutral-500">{fmtDateTime(s.starts_at)} · {s.class_type === 'private' ? 'Private' : 'Group class'}</p></div>
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold">{s.attendee_count}/{s.capacity}</span>
            </Link>
          ))}
        </div>
      )}
      {form && <ScheduleForm onClose={() => setForm(false)} onSaved={reload} />}
    </>
  );
}
