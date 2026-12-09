import { Link } from 'react-router-dom';
import { api, useLoad } from '../api';
import { Card, PageHeader, Spinner, fmtDateTime, cx } from '../components/ui';

const BAR = { High: 'bg-rose-500', Medium: 'bg-amber-400', Low: 'bg-emerald-500' };

export default function Dashboard() {
  const { data: d, loading, error } = useLoad(() => api.get('/dashboard/summary'));
  if (loading) return <Spinner />;
  if (error) return <p className="text-rose-600">{error}</p>;
  const st = d.reminders_by_status;
  const stats = [
    ['Customer', d.customers], ['Scheduled', st.scheduled], ['Sent', st.sent],
    ['Response rate', d.response_rate === null ? '-' : `${Math.round(d.response_rate * 100)}%`],
  ];
  const maxP = Math.max(1, ...Object.values(d.priority_distribution));
  return (
    <>
      <PageHeader title="Beranda" sub="Ringkasan follow-up hari ini" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, v]) => <Card key={k}><p className="text-xs font-semibold text-neutral-500">{k}</p><p className="mt-1 text-2xl font-extrabold">{v}</p></Card>)}
      </div>
      <Card className="mt-4">
        <h2 className="mb-3 font-bold">Distribusi prioritas</h2>
        <div className="space-y-2.5">
          {Object.entries(d.priority_distribution).map(([k, n]) => (
            <Link to={`/customers?priority=${k}`} key={k} className="flex items-center gap-3 text-sm">
              <span className="w-16 font-medium">{k}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-neutral-100"><div className={cx('h-full rounded-full', BAR[k])} style={{ width: `${(n / maxP) * 100}%` }} /></div>
              <span className="w-6 text-right text-neutral-500">{n}</span>
            </Link>
          ))}
        </div>
      </Card>
      <h2 className="mb-2 mt-6 font-bold">Jadwal terdekat</h2>
      <div className="space-y-2">
        {d.upcoming_schedules.length === 0 && <p className="text-sm text-neutral-400">Belum ada jadwal mendatang.</p>}
        {d.upcoming_schedules.map((s) => (
          <Link key={s.id} to={`/schedules/${s.id}`} className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-100 hover:ring-rose-200">
            <div><p className="font-bold">{s.title}</p><p className="text-xs text-neutral-500">{fmtDateTime(s.starts_at)}</p></div>
            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold">{s.attendee_count} peserta</span>
          </Link>
        ))}
      </div>
    </>
  );
}
