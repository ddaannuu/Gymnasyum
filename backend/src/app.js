require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { requireAuth } = require('./middleware/auth');

const app = express();
app.use(cors({ origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',') }));
app.use(express.json());

app.get('/', (req, res) => res.json({ name: 'Gymnasyum Smart Reminder API', health: '/health', docs: 'lihat README.md', login: 'POST /api/auth/login' }));
app.get('/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/customers', requireAuth, require('./routes/customers'));
app.use('/api/schedules', requireAuth, require('./routes/schedules'));
app.use('/api/reminders', requireAuth, require('./routes/reminders'));
app.use('/api/dashboard', requireAuth, require('./routes/dashboard'));

app.use((req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan' }));

// Penanganan error terpusat
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Format JSON tidak valid' });
  if (err.code === '23503') return res.status(422).json({ error: 'Data terkait tidak ditemukan' });
  if (err.code === '22P02' || err.code === '22007') return res.status(422).json({ error: 'Format data tidak valid' });
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan pada server' });
});

module.exports = app;
