require('dotenv').config({ quiet: true })
const db = require('../config/db')
const bcrypt = require('bcrypt')
const { body } = require('express-validator')

async function createAdmin(args, password) {
  const [name, email] = args.map((s) => s.trim())

  if (
    !name ||
    [...name].length < 2 ||
    [...name].length > 100 ||
    !email ||
    !(await body('email').isEmail().run({ body: { email } })).isEmpty() ||
    !password ||
    [...password].length < 12 ||
    Buffer.byteLength(password) > 72
  )
    throw Error()
  await db.execute(
    "INSERT INTO users (full_name,email,password_hash,role,language,status) VALUES (?,?,?,'admin','en','active')",
    [name, email.toLowerCase(), await bcrypt.hash(password, 12)],
  )
}
module.exports = createAdmin
if (require.main === module)
  createAdmin(process.argv.slice(2), process.env.ADMIN_PASSWORD)
    .then(() => console.log('Administrator created'))
    .catch((err) => {
      console.error(
        err.code === 'ER_DUP_ENTRY'
          ? 'Email already registered'
          : 'Check arguments, ADMIN_PASSWORD and database connection',
      )
      process.exitCode = 1
    })
    .finally(() => db.end())
