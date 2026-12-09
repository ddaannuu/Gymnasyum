const router = require('express').Router();
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');
const { validateLogin } = require('../lib/validators');
const { rejectInvalid } = require('../lib/http');

router.post('/login', async (req, res) => {
  if (rejectInvalid(res, validateLogin(req.body))) return;
  const { rows } = await pool.query('SELECT * FROM admins WHERE email = $1', [String(req.body.email).trim().toLowerCase()]);
  const admin = rows[0];
  if (!admin || !(await bcrypt.compare(String(req.body.password), admin.password_hash)))
    return res.status(401).json({ error: 'Email atau kata sandi salah' });
  res.json({ token: signToken(admin), admin: { id: admin.id, name: admin.name, email: admin.email } });
});

router.get('/me', requireAuth, (req, res) => res.json({ admin: req.admin }));

module.exports = router;
