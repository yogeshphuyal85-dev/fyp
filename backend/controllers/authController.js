const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const db = require('../config/db')
const { secret, ttl, cookie } = require('../config/auth')

exports.register = async (req, res) => {
  const { full_name, email, password, language = 'en' } = req.body
  const [[existing]] = await db.execute('SELECT user_id FROM users WHERE email = ?', [email])
  if (existing)
    return res.status(409).json({ success: false, message: 'Email is already registered' })
  // The unique index also handles simultaneous registrations.
  const [result] = await db.execute(
    'INSERT INTO users (full_name,email,password_hash,role,language,status) VALUES (?,?,?,?,?,?)',
    [full_name, email, await bcrypt.hash(password, 12), 'user', language, 'active'],
  )
  res
    .status(201)
    .json({
      success: true,
      message: 'Registration successful',
      user: { user_id: result.insertId, full_name, email, role: 'user', language },
    })
}

exports.login = async (req, res) => {
  const { email, password } = req.body
  const [[row]] = await db.execute(
    'SELECT user_id,full_name,email,role,status,language,password_hash,session_version FROM users WHERE email=?',
    [email],
  )
  if (!row || !(await bcrypt.compare(password, row.password_hash)))
    return res.status(401).json({ success: false, message: 'Invalid email or password' })
  if (row.status !== 'active')
    return res.status(403).json({ success: false, code: 'SUSPENDED', message: 'Account suspended' })

  const { password_hash, session_version, ...user } = row
  const token = jwt.sign(
    { user_id: user.user_id, role: user.role, version: session_version },
    secret,
    { algorithm: 'HS256', expiresIn: ttl },
  )
  res.cookie('token', token, { ...cookie, expires: new Date(jwt.decode(token).exp * 1000) })
  res.json({ success: true, message: 'Login successful', user })
}

exports.getMe = (req, res) => res.json({ success: true, user: req.user })

async function verifyPassword(req) {
  if (!req.body.current_password) return false
  const [[row]] = await db.execute(
    'SELECT password_hash FROM users WHERE user_id=? AND session_version=?',
    [req.user.user_id, req.version],
  )
  return row && bcrypt.compare(req.body.current_password, row.password_hash)
}
const incorrect = (res) =>
  res.status(400).json({
    success: false,
    code: 'CURRENT_PASSWORD',
    message: 'Enter the correct current password',
  })

// A concurrent logout or password reset must invalidate pending writes too.
async function update(req, res, assignment, params) {
  const [result] = await db.execute(
    'UPDATE users SET ' + assignment + " WHERE user_id=? AND session_version=? AND status='active'",
    [...params, req.user.user_id, req.version],
  )
  if (result.affectedRows) return true
  res.status(401).json({ success: false, message: 'Sign in again' })
  return false
}

exports.profile = async (req, res) => {
  const { full_name, email } = req.body
  const changesEmail = email !== undefined && email !== req.user.email
  if (changesEmail && !(await verifyPassword(req))) return incorrect(res)
  const saved = changesEmail
    ? await update(req, res, 'full_name=?, email=?', [full_name, email])
    : await update(req, res, 'full_name=?', [full_name])
  if (saved)
    res.json({ success: true, user: { ...req.user, full_name, email: email ?? req.user.email } })
}

exports.language = async (req, res) => {
  const { language } = req.body
  if (await update(req, res, 'language=?', [language]))
    res.json({ success: true, user: { ...req.user, language } })
}

function signedOut(res, message) {
  res.clearCookie('token', cookie)
  res.json({ success: true, message })
}

exports.changePassword = async (req, res) => {
  const { current_password, new_password } = req.body
  if (!(await verifyPassword(req))) return incorrect(res)
  if (current_password === new_password)
    return res
      .status(400)
      .json({ success: false, code: 'REUSED', message: 'Choose a different password' })
  const hash = await bcrypt.hash(new_password, 12)
  if (await update(req, res, 'password_hash=?, session_version=session_version+1', [hash]))
    signedOut(res, 'Password changed. Sign in again.')
}

exports.logout = async (req, res) => {
  if (await update(req, res, 'session_version=session_version+1', []))
    signedOut(res, 'Logout successful')
}
