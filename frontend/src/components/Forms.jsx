import { useState } from 'react';
import { api, errMsg, useLoad, ApiError } from '../api';
import { Button, ErrorBox, Field, Modal, SEGMENT, fmtDateTime, inputCls, toLocalInput } from './ui';

// Hook kecil untuk submit form dengan error validasi per-kolom (dari 422 backend)
function useSubmit(action, onDone) {
  const [errors, setErrors] = useState({});
  const [general, setGeneral] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({}); setGeneral('');
    try { await action(); onDone(); }
    catch (err) { err instanceof ApiError && err.details && Object.keys(err.details).length ? setErrors(err.details) : setGeneral(errMsg(err)); }
    finally { setBusy(false); }
  };
  return { errors, general, busy, submit };
}

export function CustomerForm({ customer, onClose, onSaved }) {
  const [f, setF] = useState({ name: '', phone: '', segment: 'umum', sessions_left: 0, notes: '', ...customer, last_visit_date: customer?.last_visit_date?.slice(0, 10) || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const { errors, general, busy, submit } = useSubmit(
    () => (customer ? api.put(`/customers/${customer.id}`, f) : api.post('/customers', f)),
    () => { onSaved(); onClose(); });
  return (
    <Modal title={customer ? 'Ubah customer' : 'Customer baru'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Nama" error={errors.name}><input className={inputCls} value={f.name} onChange={set('name')} /></Field>
        <Field label="Nomor WhatsApp" error={errors.phone}><input className={inputCls} inputMode="tel" placeholder="08123456789" value={f.phone} onChange={set('phone')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Segmen" error={errors.segment}>
            <select className={inputCls} value={f.segment} onChange={set('segment')}>{Object.entries(SEGMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </Field>
          <Field label="Sisa sesi" error={errors.sessions_left}><input type="number" min="0" className={inputCls} value={f.sessions_left} onChange={set('sessions_left')} /></Field>
        </div>
        <Field label="Kunjungan terakhir"><input type="date" className={inputCls} value={f.last_visit_date} onChange={set('last_visit_date')} /></Field>
        <Field label="Catatan"><textarea rows={2} className={inputCls} value={f.notes || ''} onChange={set('notes')} /></Field>
        <ErrorBox>{general}</ErrorBox>
        <Button className="w-full" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</Button>
      </form>
    </Modal>
  );
}

export function ScheduleForm({ schedule, onClose, onSaved }) {
  const [f, setF] = useState({
    title: schedule?.title || '', class_type: schedule?.class_type || 'group_class',
    starts_at: schedule ? toLocalInput(schedule.starts_at) : '', capacity: schedule?.capacity || 10,
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const body = () => ({ ...f, starts_at: f.starts_at ? new Date(f.starts_at).toISOString() : '' });
  const { errors, general, busy, submit } = useSubmit(
    () => (schedule ? api.put(`/schedules/${schedule.id}`, body()) : api.post('/schedules', body())),
    () => { onSaved(); onClose(); });
  return (
    <Modal title={schedule ? 'Ubah / reschedule jadwal' : 'Jadwal baru'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Judul kelas" error={errors.title}><input className={inputCls} placeholder="Zumba Pagi" value={f.title} onChange={set('title')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jenis" error={errors.class_type}>
            <select className={inputCls} value={f.class_type} onChange={set('class_type')}><option value="group_class">Group class</option><option value="private">Private</option></select>
          </Field>
          <Field label="Kapasitas" error={errors.capacity}><input type="number" min="1" className={inputCls} value={f.capacity} onChange={set('capacity')} /></Field>
        </div>
        <Field label="Tanggal & jam" error={errors.starts_at}><input type="datetime-local" className={inputCls} value={f.starts_at} onChange={set('starts_at')} /></Field>
        {schedule && <p className="text-xs text-neutral-500">Reminder berstatus Scheduled ikut diperbarui dan draft lamanya ditandai perlu dibuat ulang.</p>}
        <ErrorBox>{general}</ErrorBox>
        <Button className="w-full" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</Button>
      </form>
    </Modal>
  );
}

export function NewReminderModal({ customerId, onClose, onSaved }) {
  const customers = useLoad(() => api.get('/customers?sort=name'));
  const schedules = useLoad(() => api.get('/schedules?upcoming=true'));
  const [f, setF] = useState({ customer_id: customerId || '', schedule_id: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const { errors, general, busy, submit } = useSubmit(
    () => api.post('/reminders', { customer_id: f.customer_id, schedule_id: f.schedule_id || null,
      scheduled_for: f.schedule_id ? new Date(new Date(schedules.data.find((s) => String(s.id) === f.schedule_id).starts_at) - 864e5).toISOString() : null }),
    () => { onSaved(); onClose(); });
  return (
    <Modal title="Reminder baru" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {!customerId && (
          <Field label="Customer" error={errors.customer_id}>
            <select className={inputCls} value={f.customer_id} onChange={set('customer_id')}>
              <option value="">Pilih customer…</option>
              {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Jadwal" error={errors.schedule_id}>
          <select className={inputCls} value={f.schedule_id} onChange={set('schedule_id')}>
            <option value="">Pilih jadwal…</option>
            {schedules.data?.map((s) => <option key={s.id} value={s.id}>{s.title} · {fmtDateTime(s.starts_at)}</option>)}
          </select>
        </Field>
        <ErrorBox>{general}</ErrorBox>
        <Button className="w-full" disabled={busy}>Buat reminder</Button>
      </form>
    </Modal>
  );
}
