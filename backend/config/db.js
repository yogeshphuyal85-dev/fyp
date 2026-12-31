const mysql = require('mysql2/promise')
const fs = require('node:fs')
const env = process.env
const local =
  (env.NODE_ENV || 'development') === 'development' &&
  ['localhost', '127.0.0.1', '::1'].includes(env.DB_HOST) &&
  !env.DB_SSL_CA

if (!local && (!env.DB_HOST || require('node:net').isIP(env.DB_HOST)))
  throw Error('Set a MySQL DNS hostname matching the certificate')
if (!local && !env.DB_SSL_CA) throw Error('Set DB_SSL_CA for verified MySQL TLS')

module.exports = mysql.createPool({
  host: env.DB_HOST,
  port: Number(env.DB_PORT || 3306),
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  allowPublicKeyRetrieval: local,
  ssl: local
    ? undefined
    : {
        ca: fs.readFileSync(env.DB_SSL_CA),
        rejectUnauthorized: true,
        verifyIdentity: true,
      },
  waitForConnections: true,
  connectionLimit: 10,
})
