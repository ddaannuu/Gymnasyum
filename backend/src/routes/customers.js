const router = require('express').Router();
const pool = require('../db');
const { validateCustomer } = require('../lib/validators');
const { rejectInvalid, toId, notFound } = require('../lib/http');
const { refreshPriorities, loadFeatures } = require('../services/priority');

const ORDER = {
  priority: `CASE priority_label WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 WHEN 'Low' THEN 3 ELSE 4 END, name`,
  name: 'name',
  last_visit: 'last_visit_date ASC NULLS FIRST, name',
};
const clean = (b) => ({
  name: String(b.name).trim(),
  phone: String(b.phone).replace(/[\s-]/g, ''),
  segment: b.segment || 'umum',
  sessions_left: b.sessions_left === undefined || b.sessions_left === '' ? 0 : +b.sessions_left,
  last_visit_date: b.last_visit_date || null,
  notes: b.notes ? String(b.notes).trim() : null,
});

// Hitung ulang prioritas semua customer lewat /predict
router.post('/refresh-priority', async (req, res) => res.json({ updated: await refreshPriorities() }));

router.get('/', async (req, res) => {
  const { q, priority, sort = 'priority' } = req.query;
  const where = [];
  const params = [];
  if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR phone ILIKE $${params.length})`); }
  if (['High', 'Medium', 'Low'].includes(priority)) { params.push(priority); where.push(`priority_label = $${params.length}`); }
  const sql = `SELECT * FROM customers ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${ORDER[sort] || ORDER.priority}`;
  res.json((await pool.query(sql, params)).rows);
});

router.get('/:id', async (req, res) => {
  const id = toId(req.params.id);
  const { rows } = id ? await pool.query('SELECT * FROM customers WHERE id = $1', [id]) : { rows: [] };
  if (!rows[0]) return notFound(res, 'Customer');
  const [history, reminders, features] = await Promise.all([
    pool.query(
      `SELECT s.id AS schedule_id, s.title, s.starts_at, sc.attendance FROM schedule_customers sc
       JOIN schedules s ON s.id = sc.schedule_id WHERE sc.customer_id = $1 ORDER BY s.starts_at DESC`, [id]),
    pool.query(
      `SELECT r.*, s.title AS schedule_title, s.starts_at AS schedule_starts_at FROM reminders r
       LEFT JOIN schedules s ON s.id = r.schedule_id WHERE r.customer_id = $1 ORDER BY r.created_at DESC`, [id]),
    loadFeatures([id]),
  ]);
  res.json({ ...rows[0], history: history.rows, reminders: reminders.rows, features: features[0] });
});

router.post('/', async (req, res) => {
  if (rejectInvalid(res, validateCustomer(req.body))) return;
  const c = clean(req.body);
  const { rows } = await pool.query(
    `INSERT INTO customers (name, phone, segment, sessions_left, last_visit_date, notes)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [c.name, c.phone, c.segment, c.sessions_left, c.last_visit_date, c.notes]);
  await refreshPriorities([rows[0].id]);
  res.status(201).json(rows[0]);
});

router.put('/:id', async (req, res) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res, 'Customer');
  if (rejectInvalid(res, validateCustomer(req.body))) return;
  const c = clean(req.body);
  const { rows } = await pool.query(
    `UPDATE customers SET name=$2, phone=$3, segment=$4, sessions_left=$5, last_visit_date=$6, notes=$7
     WHERE id=$1 RETURNING *`,
    [id, c.name, c.phone, c.segment, c.sessions_left, c.last_visit_date, c.notes]);
  if (!rows[0]) return notFound(res, 'Customer');
  await refreshPriorities([id]);
  res.json(rows[0]);
});

router.delete('/:id', async (req, res) => {
  const id = toId(req.params.id);
  const r = id ? await pool.query('DELETE FROM customers WHERE id = $1', [id]) : { rowCount: 0 };
  if (!r.rowCount) return notFound(res, 'Customer');
  res.status(204).end();
});

module.exports = router;
