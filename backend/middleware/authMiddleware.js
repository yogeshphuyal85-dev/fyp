const jwt = require('jsonwebtoken')
const { secret } = require('../config/auth')
const db = require('../config/db')

module.exports = async function authenticate(req, res, next) {
  const invalid = () => res.status(401).json({ success: false, message: 'Authentication required' })
  let claims
  try {
    claims = jwt.verify(req.cookies.token, secret, { algorithms: ['HS256'] })
  } catch {
    return invalid()
  }
  if (!claims.exp || !Number.isInteger(claims.user_id) || !Number.isInteger(claims.version))
    return invalid()

  const [[user]] = await db.execute(
    'SELECT user_id, full_name, email, role, language, status FROM users WHERE user_id = ? AND session_version = ?',
    [claims.user_id, claims.version],
  )
  if (!user) return invalid()
  if (user.status !== 'active')
    return res.status(403).json({ success: false, code: 'SUSPENDED', message: 'Account suspended' })
  req.user = user
  req.version = claims.version
  next()
}
