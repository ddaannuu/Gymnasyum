const { validateCustomer, validateSchedule, validateDraft, validateLogin, hasErrors } = require('../src/lib/validators');

describe('validateCustomer', () => {
  test('data lengkap valid', () => expect(hasErrors(validateCustomer({ name: 'Sri', phone: '081234567890', segment: 'ibu', sessions_left: 4 }))).toBe(false));
  test('nama kosong ditolak', () => expect(validateCustomer({ name: '  ', phone: '081234567890' }).name).toBeDefined());
  test('nomor telepon berisi huruf ditolak', () => expect(validateCustomer({ name: 'Sri', phone: '0812abc4567' }).phone).toBeDefined());
  test('nomor dengan spasi/strip diterima', () => expect(validateCustomer({ name: 'Sri', phone: '0812-3456 7890' }).phone).toBeUndefined());
  test('segmen dan sisa sesi tidak valid ditolak', () => {
    const e = validateCustomer({ name: 'Sri', phone: '081234567890', segment: 'x', sessions_left: -1 });
    expect(e.segment && e.sessions_left).toBeTruthy();
  });
});

describe('validateSchedule', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  test('jadwal besok valid', () => expect(hasErrors(validateSchedule({ title: 'Zumba', starts_at: '2026-12-02T08:00:00Z' }, now))).toBe(false));
  test('tanggal lampau ditolak', () => expect(validateSchedule({ title: 'Zumba', starts_at: '2026-11-01T08:00:00Z' }, now).starts_at).toMatch(/masa lalu/));
  test('jam kosong ditolak', () => expect(validateSchedule({ title: 'Zumba', starts_at: '' }, now).starts_at).toBeDefined());
  test('format tidak valid ditolak', () => expect(validateSchedule({ title: 'Zumba', starts_at: 'besok' }, now).starts_at).toBeDefined());
});

test('draft kosong ditolak, draft berisi diterima', () => {
  expect(validateDraft({ draft: '   ' }).draft).toBeDefined();
  expect(hasErrors(validateDraft({ draft: 'Halo' }))).toBe(false);
});

test('login: kolom kosong ditolak', () => expect(Object.keys(validateLogin({}))).toEqual(['email', 'password']));
