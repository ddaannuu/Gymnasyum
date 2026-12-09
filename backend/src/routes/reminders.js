const router = require('express').Router();
const pool = require('../db');
const ai = require('../services/aiClient');
const { validateDraft } = require('../lib/validators');
const { STATUSES, canTransition } = require('../lib/statusFlow');
const { rejectInvalid, toId, notFound } = require('../lib/http');
const { refreshPriorities } = require('../services/priority');

const SELECT = `SELECT r.*, c.name AS customer_name, c.phone AS customer_phone, c.segment, c.priority_label,
  s.title AS schedule_title, s.starts_at AS schedule_starts_at
  FROM reminders r JOIN customers c ON c.id = r.customer_id LEFT JOIN schedules s ON s.id = r.schedule_id`;

const getOne = async (id) => (id ? (await pool.query(`${SELECT} WHERE r.id = $1`, [id])).rows[0] : null);

router.get('/', async (req, res) => {
  const where = [];
  const params = [];
  for (const [key, col] of [['status', 'r.status'], ['customer_id', 'r.customer_id'], ['schedule_id', 'r.schedule_id']]) {
    if (req.query[key]) { params.push(req.query[key]); where.push(`${col} = $${params.length}`); }
  }
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY CASE r.status WHEN 'scheduled' THEN 1 WHEN 'sent' THEN 2 ELSE 3 END, r.scheduled_for NULLS LAST, r.id DESC`;
  res.json((await pool.query(sql, params)).rows);
});

router.get('/:id', async (req, res) => {
  const r = await getOne(toId(req.params.id));
  r ? res.json(r) : notFound(res, 'Reminder');
});

router.post('/', async (req, res) => {
  const cid = toId(req.body.customer_id);
  if (!cid || !(await pool.query('SELECT 1 FROM customers WHERE id = $1', [cid])).rowCount)
    return rejectInvalid(res, { customer_id: 'Customer wajib dipilih' });
  if (req.body.draft !== undefined && rejectInvalid(res, validateDraft(req.body))) return;
  const { rows } = await pool.query(
    'INSERT INTO reminders (customer_id, schedule_id, scheduled_for, draft) VALUES ($1,$2,$3,$4) RETURNING id',
    [cid, toId(req.body.schedule_id), req.body.scheduled_for || null, req.body.draft || null]);
  res.status(201).json(await getOne(rows[0].id));
});

// Simpan hasil suntingan draft (draft kosong ditolak)
router.put('/:id', async (req, res) => {
  const id = toId(req.params.id);
  if (!(await getOne(id))) return notFound(res, 'Reminder');
  if (rejectInvalid(res, validateDraft(req.body))) return;
  await pool.query('UPDATE reminders SET draft = $2, draft_stale = false WHERE id = $1', [id, req.body.draft.trim()]);
  res.json(await getOne(id));
});

router.delete('/:id', async (req, res) => {
  const id = toId(req.params.id);
  const r = id ? await pool.query('DELETE FROM reminders WHERE id = $1', [id]) : { rowCount: 0 };
  if (!r.rowCount) return notFound(res, 'Reminder');
  res.status(204).end();
});

// Buat draft lewat Generative AI. Draft dikembalikan untuk ditinjau admin, belum disimpan.
router.post('/:id/generate-draft', async (req, res) => {
  const r = await getOne(toId(req.params.id));
  if (!r) return notFound(res, 'Reminder');
  if (!r.schedule_starts_at)
    return rejectInvalid(res, { schedule_id: 'Data jadwal kosong, hubungkan reminder dengan jadwal terlebih dahulu' });
  const d = new Date(r.schedule_starts_at);
  const out = await ai.generateDraft({
    customer_name: r.customer_name,
    segment: r.segment,
    priority: r.priority_label || 'Low',
    class_title: r.schedule_title,
    class_date: d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }),
    class_time: d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).replace('.', ':'),
  });
  res.json({ draft: out.draft, source: out.source || 'ai' });
});

// Scheduled -> Sent -> Responded / No Response (setiap perubahan dicatat beserta waktunya)
router.patch('/:id/status', async (req, res) => {
  const id = toId(req.params.id);
  const to = req.body.status;
  if (!STATUSES.includes(to)) return rejectInvalid(res, { status: 'Status tidak valid' });
  const cur = await getOne(id);
  if (!cur) return notFound(res, 'Reminder');
  if (!canTransition(cur.status, to))
    return res.status(409).json({ error: `Perpindahan status ${cur.status} → ${to} tidak diizinkan` });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE reminders SET status = $2,
         sent_at = CASE WHEN $2 = 'sent' THEN now() ELSE sent_at END,
         resolved_at = CASE WHEN $2 IN ('responded','no_response') THEN now() ELSE resolved_at END
       WHERE id = $1`, [id, to]);
    await client.query(
      'INSERT INTO reminder_status_log (reminder_id, from_status, to_status, changed_by) VALUES ($1,$2,$3,$4)',
      [id, cur.status, to, req.admin?.id || null]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  await refreshPriorities([cur.customer_id]); // respons baru menjadi histori untuk prediksi berikutnya
  res.json(await getOne(id));
});

router.get('/:id/log', async (req, res) =>
  res.json((await pool.query('SELECT * FROM reminder_status_log WHERE reminder_id = $1 ORDER BY changed_at', [toId(req.params.id)])).rows));

module.exports = router;
