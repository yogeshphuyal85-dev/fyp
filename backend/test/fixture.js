// A temporary table shadows users only on this dedicated connection.
// Never fall back to a pooled connection for test writes.
const path = require('node:path')
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true })
const crypto = require('node:crypto')
const bcrypt = require('bcrypt')
const db = require('../config/db')
const secret = crypto.randomBytes(48).toString('hex')
const origin = 'http://localhost:5194'
Object.assign(process.env, { JWT_SECRET: secret, CLIENT_URL: origin, JWT_EXPIRES_IN: '1h' })

async function fixture(port = 0) {
  const connection = await db.getConnection()
  try {
    await connection.query('CREATE TEMPORARY TABLE test_structure LIKE users')
    await connection.query('CREATE TEMPORARY TABLE users LIKE test_structure')
    db.execute = connection.execute.bind(connection)
    const password = crypto.randomUUID()
    const hash = await bcrypt.hash(password, 4)
    await db.execute(
      "INSERT INTO users (full_name,email,password_hash,role,status,language) VALUES ('Test Admin','admin@example.org',?,'admin','active','en'),('Paused User','paused@example.org',?,'user','suspended','en')",
      [hash, hash],
    )
    const server = require('../index').listen(port, '127.0.0.1')
    await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject))
    return {
      password,
      url: 'http://127.0.0.1:' + server.address().port + '/api/auth/',
      async close() {
        server.close()
        connection.destroy()
        await db.end()
      },
    }
  } catch (err) {
    connection.destroy()
    await db.end()
    throw err
  }
}
module.exports = { fixture, secret, origin }
