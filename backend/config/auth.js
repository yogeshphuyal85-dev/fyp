const { JWT_SECRET: secret, JWT_EXPIRES_IN: ttl = '1d', CLIENT_URL: origin } = process.env
const secure = process.env.NODE_ENV === 'production'
if (!secret || secret.trim().length < 32 || new Set(secret).size < 10)
  throw Error('Set JWT_SECRET to a long random secret (32+ characters)')
if (!/^[1-9]\d{0,6}[smhd]$/.test(ttl)) throw Error('Invalid JWT_EXPIRES_IN')
if (
  !origin ||
  new URL(origin).origin !== origin ||
  !/^https?:/.test(origin) ||
  (secure && !origin.startsWith('https://'))
)
  throw Error('Invalid CLIENT_URL')
module.exports = {
  secret,
  ttl,
  origin,
  cookie: { httpOnly: true, secure, sameSite: 'strict', path: '/' },
}
