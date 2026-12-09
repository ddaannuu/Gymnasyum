const jwt = require('jsonwebtoken');

const secret = () => process.env.JWT_SECRET || 'dev-secret-ubah-di-produksi';
const signToken = (admin) => jwt.sign({ id: admin.id, email: admin.email, name: admin.name }, secret(), { expiresIn: '8h' });

function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Silakan login terlebih dahulu' });
  try {
    req.admin = jwt.verify(token, secret());
    next();
  } catch {
    res.status(401).json({ error: 'Sesi tidak valid atau sudah berakhir' });
  }
}

module.exports = { requireAuth, signToken };
