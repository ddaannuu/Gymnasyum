require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pg = require('pg');

pg.types.setTypeParser(1082, (v) => v); // DATE tetap string 'YYYY-MM-DD'

// Tanpa DATABASE_URL (atau USE_EMBEDDED_DB=true) -> database dummy bawaan (PGlite = PostgreSQL di dalam proses Node).
const embedded = !process.env.DATABASE_URL || process.env.USE_EMBEDDED_DB === 'true';
let db;

if (!embedded) {
  db = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false,
  });
  db.embedded = false;
  db.init = async () => {};
} else {
  let lite = null;
  const get = () => (lite ||= (async () => {
    const { PGlite } = require('@electric-sql/pglite');
    // EMBEDDED_DB_DIR (opsional) menyimpan data ke folder; kosong = hilang saat server dimatikan
    const inst = new PGlite(process.env.EMBEDDED_DB_DIR || undefined, { parsers: { 1082: (v) => v } });
    await inst.waitReady;
    await inst.exec(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8'));
    return inst;
  })());
  const query = async (text, params) => {
    const r = await (await get()).query(text, params);
    return { ...r, rowCount: Math.max(r.affectedRows || 0, r.rows.length) }; // samakan dengan hasil driver pg
  };
  db = {
    embedded: true,
    query,
    connect: async () => ({ query, release() {} }),
    end: async () => { if (lite) await (await lite).close(); },
    init: () => get(),
  };
}

module.exports = db;
