require('dotenv').config({ quiet: true })
const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const { origin } = require('./config/auth')
const db = require('./config/db')
const authRoutes = require('./routes/authRoutes')

const app = express()
app.disable('x-powered-by')
app.use(cors({ origin, credentials: true, allowedHeaders: ['Content-Type', 'X-WildGuard'] }))
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  // Cross-origin scripts need an approved preflight to send this header.
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    (req.get('Origin') !== origin || req.get('X-WildGuard') !== '1')
  ) {
    return res.status(403).json({ success: false, message: 'Request origin or header rejected' })
  }
  next()
})
app.use(express.json({ limit: '16kb' }))
app.use(cookieParser())
app.use('/api/auth', authRoutes)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.code === 'ER_DUP_ENTRY')
    return res.status(409).json({ success: false, message: 'Email is already registered' })
  if (err.status >= 400 && err.status < 500)
    return res.status(err.status).json({ success: false, message: 'Invalid request body' })
  res.status(500).json({ success: false, message: 'Internal server error' })
})

if (require.main === module) {
  const port = process.env.PORT || 5000
  db.query('SELECT session_version FROM users LIMIT 0')
    .then(() => app.listen(port, () => console.log('WildGuard API listening on port', port)))
    .catch((err) => {
      console.error('Check MySQL and migration 001', err.code)
      process.exit(1)
    })
}
module.exports = app
