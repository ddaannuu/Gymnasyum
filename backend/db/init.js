require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../src/db');

(async () => {
  if (pool.embedded) { console.log('Mode database dummy: skema dibuat otomatis saat server dijalankan.'); return; }
  await pool.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  console.log('Skema database siap.');
  await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
