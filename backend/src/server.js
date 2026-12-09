const app = require('./app');
const db = require('./db');
const port = process.env.PORT || 4000;

(async () => {
  if (db.embedded) {
    await db.init();
    const { rows } = await db.query('SELECT 1 FROM admins LIMIT 1');
    if (!rows.length) await require('../db/seed').runSeed(); // isi data dummy saat pertama kali
    console.log('Mode database DUMMY (PGlite): data hilang saat server dimatikan. Isi DATABASE_URL untuk PostgreSQL asli.');
  }
  app.listen(port, () => console.log(`Backend berjalan di http://localhost:${port}`));
})().catch((e) => { console.error(e); process.exit(1); });
