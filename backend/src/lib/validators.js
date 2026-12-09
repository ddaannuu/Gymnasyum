// Validator sederhana: mengembalikan objek { field: pesan } (kosong = valid)
const SEGMENTS = ['ibu', 'lansia', 'umum'];
const CLASS_TYPES = ['group_class', 'private'];
const empty = (v) => v === undefined || v === null || String(v).trim() === '';

function validateCustomer(b = {}) {
  const e = {};
  if (empty(b.name)) e.name = 'Nama wajib diisi';
  if (empty(b.phone)) e.phone = 'Nomor telepon wajib diisi';
  else if (!/^\+?\d{8,15}$/.test(String(b.phone).replace(/[\s-]/g, '')))
    e.phone = 'Nomor telepon hanya boleh angka (8–15 digit)';
  if (b.segment !== undefined && !SEGMENTS.includes(b.segment)) e.segment = 'Segmen tidak valid';
  if (b.sessions_left !== undefined && (!Number.isInteger(+b.sessions_left) || +b.sessions_left < 0))
    e.sessions_left = 'Sisa sesi harus bilangan bulat ≥ 0';
  return e;
}

function validateSchedule(b = {}, now = new Date()) {
  const e = {};
  if (empty(b.title)) e.title = 'Judul jadwal wajib diisi';
  if (b.class_type !== undefined && !CLASS_TYPES.includes(b.class_type)) e.class_type = 'Jenis kelas tidak valid';
  if (empty(b.starts_at)) e.starts_at = 'Tanggal dan jam wajib diisi';
  else if (Number.isNaN(new Date(b.starts_at).getTime())) e.starts_at = 'Format tanggal/jam tidak valid';
  else if (new Date(b.starts_at) < now) e.starts_at = 'Tanggal dan jam tidak boleh di masa lalu';
  if (b.capacity !== undefined && (!Number.isInteger(+b.capacity) || +b.capacity < 1))
    e.capacity = 'Kapasitas minimal 1';
  return e;
}

const validateDraft = (b = {}) => (empty(b.draft) ? { draft: 'Draft tidak boleh kosong' } : {});

function validateLogin(b = {}) {
  const e = {};
  if (empty(b.email)) e.email = 'Email wajib diisi';
  if (empty(b.password)) e.password = 'Kata sandi wajib diisi';
  return e;
}

const hasErrors = (e) => Object.keys(e).length > 0;

module.exports = { validateCustomer, validateSchedule, validateDraft, validateLogin, hasErrors };
