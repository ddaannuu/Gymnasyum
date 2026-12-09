const { hasErrors } = require('./validators');

// Kirim 422 bila ada error validasi. Mengembalikan true jika response sudah dikirim.
function rejectInvalid(res, errors) {
  if (!hasErrors(errors)) return false;
  res.status(422).json({ error: 'Data tidak valid', details: errors });
  return true;
}

const toId = (v) => (/^\d+$/.test(String(v)) ? parseInt(v, 10) : null);
const notFound = (res, what = 'Data') => res.status(404).json({ error: `${what} tidak ditemukan` });

module.exports = { rejectInvalid, toId, notFound };
