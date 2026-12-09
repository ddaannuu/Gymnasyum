const pool = require('../db');
const ai = require('./aiClient');

// Fitur histori per customer, dirangkum dari kehadiran dan respons reminder.
const FEATURES_SQL = `
SELECT c.id AS customer_id,
  COALESCE(CURRENT_DATE - c.last_visit_date, 365) AS days_since_last_visit,
  COALESCE(a.attended, 0) AS attendance_count,
  CASE WHEN COALESCE(a.total, 0) = 0 THEN 0 ELSE a.no_show::float / a.total END AS no_show_ratio,
  CASE WHEN COALESCE(r.done, 0) = 0 THEN NULL ELSE r.responded::float / r.done END AS response_rate,
  c.sessions_left
FROM customers c
LEFT JOIN (
  SELECT customer_id,
    COUNT(*) FILTER (WHERE attendance = 'attended')::int AS attended,
    COUNT(*) FILTER (WHERE attendance = 'no_show')::int AS no_show,
    COUNT(*) FILTER (WHERE attendance IN ('attended','no_show','cancelled'))::int AS total
  FROM schedule_customers GROUP BY customer_id) a ON a.customer_id = c.id
LEFT JOIN (
  SELECT customer_id,
    COUNT(*) FILTER (WHERE status = 'responded')::int AS responded,
    COUNT(*) FILTER (WHERE status IN ('responded','no_response'))::int AS done
  FROM reminders GROUP BY customer_id) r ON r.customer_id = c.id
WHERE ($1::int[] IS NULL OR c.id = ANY($1))
ORDER BY c.id`;

const loadFeatures = async (ids = null) => (await pool.query(FEATURES_SQL, [ids])).rows;

// Kirim fitur ke /predict lalu simpan label + probabilitas di tabel customers.
async function refreshPriorities(ids = null) {
  const features = await loadFeatures(ids);
  if (!features.length) return 0;
  const { predictions = [] } = await ai.predict(features);
  const ok = predictions.filter((p) => ['Low', 'Medium', 'High'].includes(p.label));
  if (!ok.length) return 0;
  await pool.query(
    `UPDATE customers c SET priority_label = v.label, priority_proba = v.proba::jsonb, priority_updated_at = now()
     FROM unnest($1::int[], $2::text[], $3::text[]) AS v(id, label, proba) WHERE c.id = v.id`,
    [ok.map((p) => p.customer_id), ok.map((p) => p.label), ok.map((p) => JSON.stringify(p.probabilities || {}))]
  );
  return ok.length;
}

module.exports = { loadFeatures, refreshPriorities };
