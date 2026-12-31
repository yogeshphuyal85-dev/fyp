const { test } = require('node:test')
const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')
const { fixture, secret, origin } = require('./fixture')

test('WildGuard API with a temporary MySQL users table', async (t) => {
  const { password, url, close } = await fixture()
  t.after(close)
  const account = { email: 'public@example.org', password }
  const profile = { full_name: 'Test User', ...account, role: 'admin', language: 'ne' }
  let cookie = ''
  async function request(path, status, data, options = {}) {
    const method =
      { profile: 'PUT', language: 'PATCH', password: 'PUT' }[path] || (data ? 'POST' : 'GET')
    const response = await fetch(url + path, {
      method,
      headers: {
        origin,
        'X-WildGuard': '1',
        'Content-Type': 'application/json',
        cookie,
        ...options,
      },
      body: JSON.stringify(data),
    })
    const body = await response.json()
    assert.equal(response.status, status, path + ' ' + response.status + ' expected ' + status)
    assert.ok(!JSON.stringify(body).includes('password_hash'))
    if (path === 'login' && status === 200) {
      const header = response.headers.get('set-cookie')
      assert.ok(header.includes('HttpOnly') && header.includes('SameSite=Strict'))
      cookie = header.split(';')[0]
    }
    return body.user
  }
  await t.test('CSRF, registration validation, duplicates and role assignment', async () => {
    await request('register', 403, profile, { origin: 'https://other.example' })
    await request('register', 403, profile, { 'X-WildGuard': '' })
    await request('register', 400, { ...profile, email: 'invalid' })
    await request('register', 400, { ...profile, password: 'क'.repeat(25) })
    await request('register', 400, { ...profile, confirm_password: 'different' })
    assert.equal((await request('register', 201, profile)).role, 'user')
    await request('register', 409, profile)
  })
  await t.test('authentication, suspension, public access and JWT expiry', async () => {
    await request('me', 401)
    await request('login', 401, { ...account, password: 'incorrect' })
    await request('login', 403, { email: 'paused@example.org', password })
    const user = await request('login', 200, account)
    assert.equal(user.language, 'ne')
    await request('user-test', 200)
    await request('admin-test', 403)
    const expired = jwt.sign({ user_id: user.user_id, version: 0 }, secret, { expiresIn: -1 })
    await request('me', 401, undefined, { cookie: 'token=' + expired })
    await request('me', 401, undefined, { cookie: 'token=bad' })
  })
  await t.test('profile identity, immutable fields and language', async () => {
    const details = {
      full_name: 'New Name',
      email: 'updated@example.org',
      role: 'admin',
      user_id: 1,
      status: 'suspended',
    }
    await request('profile', 400, details)
    await request('profile', 409, {
      ...details,
      email: 'admin@example.org',
      current_password: password,
    })
    await request('profile', 200, { ...details, current_password: password })
    const user = await request('me', 200)
    assert.equal(user.role, 'user')
    assert.equal(user.full_name, 'New Name')
    account.email = details.email
    await request('language', 400, { language: 'zz' })
    await request('language', 200, { language: 'en' })
    assert.equal((await request('me', 200)).language, 'en')
  })
  await t.test('password change and logout revoke previously issued cookies', async () => {
    const old = cookie
    const new_password = require('node:crypto').randomUUID()
    await request('password', 400, { current_password: 'incorrect', new_password })
    await request('password', 200, { current_password: password, new_password })
    await request('me', 401)
    await request('login', 401, account)
    assert.equal(
      (await request('login', 200, { ...account, password: new_password })).language,
      'en',
    )
    await request('me', 401, undefined, { cookie: old })
    await request('logout', 200, {})
    await request('me', 401)
  })
  await t.test('administrator role', async () => {
    const createAdmin = require('../scripts/create-admin')
    const args = ['Local Admin', 'local@example.org']
    await assert.rejects(createAdmin(args, 'short'))
    await createAdmin(args, password)
    await assert.rejects(createAdmin(args, password), { code: 'ER_DUP_ENTRY' })
    await request('login', 200, { email: args[1], password })
    await request('admin-test', 200)
    await request('user-test', 403)
  })
})
