// Seed data synthetic (fiktif) untuk demo lokal. Dataset penuh dari tim DS dapat diimpor menyusul.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../src/db');
const { refreshPriorities } = require('../src/services/priority');

const N = parseInt(process.env.SEED_CUSTOMERS || '40', 10);
let s = 20261124; // RNG deterministik (mulberry32)
const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const DAY = 86400000;

const FIRST = ['Sri', 'Dewi', 'Ratna', 'Wulan', 'Lestari', 'Rina', 'Siti', 'Endang', 'Yuni', 'Ani', 'Budi', 'Hadi', 'Agus', 'Joko', 'Tono', 'Maya', 'Putri', 'Nanda', 'Citra', 'Fitri'];
const LAST = ['Wijaya', 'Hartono', 'Susanto', 'Rahayu', 'Pratama', 'Kusuma', 'Santoso', 'Utami', 'Nugroho', 'Handayani'];
// tipe customer menentukan peluang hadir dan merespons (agar pola prioritas bervariasi)
const TYPES = { rajin: { att: 0.9, resp: 0.85 }, sedang: { att: 0.65, resp: 0.5 }, jarang: { att: 0.3, resp: 0.2 } };

async function runSeed() {
  await pool.query('TRUNCATE reminder_status_log, reminders, schedule_customers, schedules, customers RESTART IDENTITY CASCADE');
  const email = (process.env.ADMIN_EMAIL || 'admin@gymnasyum.test').toLowerCase();
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
  await pool.query(
    `INSERT INTO admins (name, email, password_hash) VALUES ('Admin Gymnasyum', $1, $2)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`, [email, hash]);

  const customers = [];
  for (let i = 0; i < N; i++) {
    const type = pick(['rajin', 'sedang', 'sedang', 'jarang']);
    const segment = pick(['ibu', 'ibu', 'lansia', 'umum']);
    const phone = '0812' + String(Math.floor(rnd() * 1e8)).padStart(8, '0');
    const { rows } = await pool.query(
      'INSERT INTO customers (name, phone, segment, sessions_left) VALUES ($1,$2,$3,$4) RETURNING id',
      [`${pick(FIRST)} ${pick(LAST)}`, phone, segment, Math.floor(rnd() * 12)]);
    customers.push({ id: rows[0].id, ...TYPES[type] });
  }

  const classes = ['Zumba Pagi', 'Senam Lansia', 'Yoga Sore', 'Pilates', 'Body Combat'];
  const mkSchedule = async (offsetDays) => {
    const d = new Date(Date.now() + offsetDays * DAY); d.setHours(8 + Math.floor(rnd() * 10), 0, 0, 0);
    const { rows } = await pool.query(
      'INSERT INTO schedules (title, starts_at, capacity) VALUES ($1,$2,12) RETURNING id, starts_at', [pick(classes), d]);
    return rows[0];
  };
  const members = () => customers.filter(() => rnd() < 0.3).slice(0, 12);

  // 12 kelas lampau: kehadiran + reminder yang sudah selesai (histori)
  for (let w = 12; w >= 1; w--) {
    const sch = await mkSchedule(-w * 3);
    for (const c of members()) {
      const attended = rnd() < c.att;
      await pool.query('INSERT INTO schedule_customers VALUES ($1,$2,$3)', [sch.id, c.id, attended ? 'attended' : rnd() < 0.7 ? 'no_show' : 'cancelled']);
      const responded = rnd() < c.resp;
      await pool.query(
        `INSERT INTO reminders (customer_id, schedule_id, status, scheduled_for, sent_at, resolved_at)
         VALUES ($1,$2,$3,$4,$4,$4)`, [c.id, sch.id, responded ? 'responded' : 'no_response', new Date(new Date(sch.starts_at).getTime() - DAY)]);
      if (attended) await pool.query('UPDATE customers SET last_visit_date = $2 WHERE id = $1 AND (last_visit_date IS NULL OR last_visit_date < $2::date)', [c.id, sch.starts_at]);
    }
  }
  // 4 kelas mendatang: reminder Scheduled
  for (const d of [1, 2, 4, 6]) {
    const sch = await mkSchedule(d);
    for (const c of members().slice(0, 8)) {
      await pool.query('INSERT INTO schedule_customers (schedule_id, customer_id) VALUES ($1,$2)', [sch.id, c.id]);
      await pool.query('INSERT INTO reminders (customer_id, schedule_id, scheduled_for) VALUES ($1,$2,$3)', [c.id, sch.id, new Date(new Date(sch.starts_at).getTime() - DAY)]);
    }
  }
  console.log('Prioritas dihitung untuk', await refreshPriorities(), 'customer.');
  console.log(`Seed selesai. Login: ${email} / ${process.env.ADMIN_PASSWORD || 'admin123'}`);
}

module.exports = { runSeed };
if (require.main === module) runSeed().then(() => pool.end()).catch((e) => { console.error(e); process.exit(1); });
