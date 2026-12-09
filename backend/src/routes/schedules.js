const router = require('express').Router();
const pool = require('../db');
const { validateSchedule } = require('../lib/validators');
const { rejectInvalid, toId, notFound } = require('../lib/http');
const { refreshPriorities } = require('../services/priority');

const ATTENDANCE = ['booked', 'attended', 'no_show', 'cancelled'];
const DAY = 24 * 3600 * 1000;

router.get('/', async (req, res) => {
  const upcoming = req.query.upcoming === 'true';
  const { rows } = await pool.query(
    `SELECT s.*, (SELECT COUNT(*)::int FROM schedule_customers sc WHERE sc.schedule_id = s.id AND sc.attendance <> 'cancelled') AS attendee_count
     FROM schedules s ${upcoming ? 'WHERE s.starts_at >= now()' : ''}
     ORDER BY s.starts_at ${upcoming ? 'ASC' : 'DESC'}`);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const id = toId(req.params.id);
  const s = id ? (await pool.query('SELECT * FROM schedules WHERE id = $1', [id])).rows[0] : null;
  if (!s) return notFound(res, 'Jadwal');
  const attendees = await pool.query(
    `SELECT c.id, c.name, c.phone, c.segment, c.priority_label, sc.attendance,
            r.id AS reminder_id, r.status AS reminder_status
     FROM schedule_customers sc JOIN customers c ON c.id = sc.customer_id
     LEFT JOIN reminders r ON r.schedule_id = sc.schedule_id AND r.customer_id = c.id
     WHERE sc.schedule_id = $1
     ORDER BY CASE c.priority_label WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 WHEN 'Low' THEN 3 ELSE 4 END, c.name`, [id]);
  res.json({ ...s, attendees: attendees.rows });
});

router.post('/', async (req, res) => {
  if (rejectInvalid(res, validateSchedule(req.body))) return;
  const b = req.body;
  const { rows } = await pool.query(
    'INSERT INTO schedules (title, class_type, starts_at, capacity) VALUES ($1,$2,$3,$4) RETURNING *',
    [b.title.trim(), b.class_type || 'group_class', b.starts_at, b.capacity || 10]);
  res.status(201).json(rows[0]);
});

// Reschedule: reminder berstatus Scheduled ikut diperbarui dan draft ditandai usang
router.put('/:id', async (req, res) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'Jadwal');
  if (rejectInvalid(res, validateSchedule(req.body))) return;
  const b = req.body;
  const { rows } = await pool.query(
    'UPDATE schedules SET title=$2, class_type=$3, starts_at=$4, capacity=$5 WHERE id=$1 RETURNING *',
    [id, b.title.trim(), b.class_type || 'group_class', b.starts_at, b.capacity || 10]);
  if (!rows[0]) return notFound(res, 'Jadwal');
  await pool.query(
    `UPDATE reminders SET scheduled_for = $2, draft_stale = (draft IS NOT NULL)
     WHERE schedule_id = $1 AND status = 'scheduled'`,
    [id, new Date(new Date(b.starts_at).getTime() - DAY)]);
  res.json(rows[0]);
});

router.delete('/:id', async (req, res) => {
  const id = toId(req.params.id);
  const r = id ? await pool.query('DELETE FROM schedules WHERE id = $1', [id]) : { rowCount: 0 };
  if (!r.rowCount) return notFound(res, 'Jadwal');
  res.status(204).end();
});

// Tambah customer ke jadwal -> otomatis membuat reminder berstatus Scheduled
router.post('/:id/attendees', async (req, res) => {
  const id = toId(req.params.id);
  const customerId = toId(req.body.customer_id);
  const s = id ? (await pool.query('SELECT * FROM schedules WHERE id = $1', [id])).rows[0] : null;
  if (!s) return notFound(res, 'Jadwal');
  if (!customerId || !(await pool.query('SELECT 1 FROM customers WHERE id = $1', [customerId])).rowCount)
    return rejectInvalid(res, { customer_id: 'Customer tidak ditemukan' });
  const count = (await pool.query(
    `SELECT COUNT(*)::int AS n FROM schedule_customers WHERE schedule_id = $1 AND attendance <> 'cancelled'`, [id])).rows[0].n;
  if (count >= s.capacity) return res.status(409).json({ error: 'Kapasitas kelas sudah penuh' });
  const ins = await pool.query(
    `INSERT INTO schedule_customers (schedule_id, customer_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id, customerId]);
  if (!ins.rowCount) return res.status(409).json({ error: 'Customer sudah terdaftar di jadwal ini' });
  await pool.query(
    `INSERT INTO reminders (customer_id, schedule_id, scheduled_for) VALUES ($1,$2,$3)`,
    [customerId, id, new Date(new Date(s.starts_at).getTime() - DAY)]);
  res.status(201).json({ schedule_id: id, customer_id: customerId });
});

router.patch('/:id/attendees/:customerId', async (req, res) => {
  const id = toId(req.params.id);
  const cid = toId(req.params.customerId);
  if (!ATTENDANCE.includes(req.body.attendance)) return rejectInvalid(res, { attendance: 'Status kehadiran tidak valid' });
  const r = await pool.query(
    'UPDATE schedule_customers SET attendance=$3 WHERE schedule_id=$1 AND customer_id=$2 RETURNING *', [id, cid, req.body.attendance]);
  if (!r.rowCount) return notFound(res, 'Peserta');
  if (req.body.attendance === 'attended')
    await pool.query(
      `UPDATE customers SET last_visit_date = GREATEST(COALESCE(last_visit_date, '1970-01-01'), (SELECT starts_at::date FROM schedules WHERE id = $2)) WHERE id = $1`,
      [cid, id]);
  await refreshPriorities([cid]);
  res.json(r.rows[0]);
});

router.delete('/:id/attendees/:customerId', async (req, res) => {
  const id = toId(req.params.id);
  const cid = toId(req.params.customerId);
  const r = await pool.query('DELETE FROM schedule_customers WHERE schedule_id=$1 AND customer_id=$2', [id, cid]);
  if (!r.rowCount) return notFound(res, 'Peserta');
  await pool.query(`DELETE FROM reminders WHERE schedule_id=$1 AND customer_id=$2 AND status='scheduled'`, [id, cid]);
  res.status(204).end();
});

module.exports = router;
