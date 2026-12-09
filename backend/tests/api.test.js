// Uji API yang tidak memerlukan database: validasi input dan proteksi autentikasi
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');

describe('Autentikasi', () => {
  test('login dengan kolom kosong -> 422', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(422);
    expect(res.body.details.email && res.body.details.password).toBeTruthy();
  });
  test.each(['customers', 'schedules', 'reminders', 'dashboard/summary'])('GET /api/%s tanpa token -> 401', async (p) =>
    expect((await request(app).get(`/api/${p}`)).status).toBe(401));
  test('token palsu -> 401', async () =>
    expect((await request(app).get('/api/customers').set('Authorization', 'Bearer palsu')).status).toBe(401));
  test('token valid dapat membaca /auth/me', async () => {
    const token = jwt.sign({ id: 1, email: 'a@b.c' }, process.env.JWT_SECRET || 'dev-secret-ubah-di-produksi');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});

describe('Validasi input (sebelum menyentuh database)', () => {
  const token = jwt.sign({ id: 1 }, process.env.JWT_SECRET || 'dev-secret-ubah-di-produksi');
  const auth = (r) => r.set('Authorization', `Bearer ${token}`);
  test('customer nama kosong & telepon huruf -> 422', async () => {
    const res = await auth(request(app).post('/api/customers')).send({ name: '', phone: 'abc' });
    expect(res.status).toBe(422);
  });
  test('jadwal tanggal lampau -> 422', async () => {
    const res = await auth(request(app).post('/api/schedules')).send({ title: 'Zumba', starts_at: '2020-01-01T08:00:00Z' });
    expect(res.status).toBe(422);
  });
  test('status reminder tidak dikenal -> 422', async () => {
    const res = await auth(request(app).patch('/api/reminders/1/status')).send({ status: 'selesai' });
    expect(res.status).toBe(422);
  });
  test('JSON rusak -> 400', async () => {
    const res = await auth(request(app).post('/api/customers')).set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
  test('endpoint tidak ada -> 404', async () => expect((await request(app).get('/api/xyz')).status).toBe(404));
});
