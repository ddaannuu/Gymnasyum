const mock = require('../lib/mockAi');

const base = () => (process.env.AI_SERVICE_URL || '').replace(/\/$/, '');

async function post(path, body) {
  const res = await fetch(`${base()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`AI service ${path} -> ${res.status}`);
  return res.json();
}

// Klasifikasi prioritas (batch). Tidak dikonfigurasi / gagal -> mock rule-based.
async function predict(customers) {
  if (!base()) return mock.predict(customers);
  try { return await post('/predict', { customers }); }
  catch (err) { console.warn('[ai] /predict gagal, memakai mock:', err.message); return mock.predict(customers); }
}

// Draft pesan. Gagal -> template cadangan.
async function generateDraft(payload) {
  if (!base()) return mock.generateDraft(payload);
  try { return await post('/generate-draft', payload); }
  catch (err) { console.warn('[ai] /generate-draft gagal, memakai template:', err.message); return mock.generateDraft(payload); }
}

module.exports = { predict, generateDraft };
