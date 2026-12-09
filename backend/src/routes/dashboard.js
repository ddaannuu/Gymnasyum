const router = require('express').Router();
const pool = require('../db');

router.get('/summary', async (req, res) => {
  const [status, priority, upcoming, totals] = await Promise.all([
    pool.query('SELECT status, COUNT(*)::int AS n FROM reminders GROUP BY status'),
    pool.query('SELECT priority_label AS label, COUNT(*)::int AS n FROM customers GROUP BY priority_label'),
    pool.query(`SELECT s.id, s.title, s.starts_at,
      (SELECT COUNT(*)::int FROM schedule_customers sc WHERE sc.schedule_id = s.id AND sc.attendance <> 'cancelled') AS attendee_count
      FROM schedules s WHERE s.starts_at >= now() ORDER BY s.starts_at LIMIT 5`),
    pool.query('SELECT (SELECT COUNT(*)::int FROM customers) AS customers'),
  ]);
  const byStatus = Object.fromEntries(['scheduled', 'sent', 'responded', 'no_response'].map((k) => [k, 0]));
  status.rows.forEach((r) => (byStatus[r.status] = r.n));
  const done = byStatus.responded + byStatus.no_response;
  res.json({
    customers: totals.rows[0].customers,
    reminders_by_status: byStatus,
    response_rate: done ? byStatus.responded / done : null,
    priority_distribution: Object.fromEntries(['High', 'Medium', 'Low'].map((k) => [k, priority.rows.find((r) => r.label === k)?.n || 0])),
    upcoming_schedules: upcoming.rows,
  });
});

module.exports = router;
