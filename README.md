# WildGuard Nepal

Protect. Report. Conserve.

This phase implements bilingual authentication for a Nepal wildlife conservation platform. Public users and administrators share a login. Wildlife modules are labelled as coming soon.

## Project layout

- backend/index.js starts Express 5 (CommonJS). config, routes, controllers and middleware handle MySQL, validation, signed cookies and role checks. migrations, scripts and test hold SQL, local tools and integration tests.
- frontend/src contains React 19 pages, components, auth context, Axios services, English and Nepali locales and an original forest illustration. Vite 8 bundles Tailwind 4, Lucide and local Fontsource fonts. frontend/tests holds Playwright checks.

## Local setup

Use Node 24, npm and the existing wildlife MySQL database. Run these commands from the repository root in PowerShell.

~~~powershell
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
~~~

Keep an existing backend/.env. For a fresh checkout copy backend/.env.example to backend/.env only if missing. Supply DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME=wildlife. Use a high-entropy JWT_SECRET from a password manager (at least 32 random bytes). JWT_EXPIRES_IN accepts a positive number followed by s, m, h or d and defaults to 1d. Set PORT=5000 and CLIENT_URL=http://localhost:5173 with no trailing slash. Only public configuration belongs in frontend/.env. VITE_API_URL defaults to http://localhost:5000/api.

### Database upgrade

The project expects the existing users schema with a primary user_id, unique email, full_name, password_hash, role, language, status, created_at and updated_at. It does not create or seed a database. In MySQL Workbench select wildlife and check the column first.

~~~sql
USE wildlife;
SHOW COLUMNS FROM users LIKE 'session_version';
~~~

If absent, execute backend/migrations/001_session_version.sql once. This adds one unsigned counter with default zero. Existing accounts are preserved. Older JWTs without a version require a new login. The API checks for this column at startup.

### Start both services

Run each command in a separate terminal at the project root.

~~~powershell
npm.cmd start --prefix backend
npm.cmd run dev --prefix frontend
~~~

Open http://localhost:5173. Use localhost consistently across both services. Restart both services after changing environment or Vite settings. For automatic backend reloads use npm.cmd run dev --prefix backend.

## Authentication API

Base path is /api/auth. Use JSON. On every write include the exact CLIENT_URL as the Origin and send X-WildGuard with value 1. Axios handles the header and credentials, and the browser supplies Origin. The JWT stays in the HTTP-only cookie. Responses include success and may contain user, message, code or validation errors with path and msg.

| Method | Path | Body or access | Result |
| --- | --- | --- | --- |
| POST | /register | full_name, email, password, optional confirm_password and language | 201 public user |
| POST | /login | email, password | 200 user and cookie |
| GET | /me | signed in | current user |
| PUT | /profile | full_name, optional email, current_password for a changed email | updated user |
| PUT | /password | current_password, new_password | all sessions revoked |
| PATCH | /language | language equal to en or ne | updated user |
| POST | /logout | signed in | all sessions revoked |
| GET | /user-test | user | role check |
| GET | /admin-test | admin | role check |

Names use 2–100 Unicode characters. New passwords require 8 or more characters and at most 72 UTF-8 bytes. Email changes verify the current password. This verifies the account holder, without verifying ownership of the new inbox. Role, status and ID are server-controlled.

Errors include 400 for invalid input or incorrect current password, 401 for invalid credentials or expired sessions, 403 for suspension, CSRF rejection or wrong role, 409 for duplicate email and 429 for rate limits.

## Create an administrator locally

Use a trusted terminal with database access. Choose an unused email and a unique password of at least 12 characters and at most 72 UTF-8 bytes. Replace the sample name and email. The password prompt is hidden. The script inserts a new administrator and cannot promote an existing account.

~~~powershell
$adminSecret = Read-Host 'New administrator password' -AsSecureString
try {
  $env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $adminSecret).Password
  npm.cmd run create-admin --prefix backend -- "Administrator Name" "admin@example.org"
} finally {
  Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
  $adminSecret.Dispose()
}
~~~

## Verification

~~~powershell
npm.cmd test --prefix backend
npm.cmd test --prefix frontend
npm.cmd run lint --prefix frontend
npm.cmd run build --prefix frontend
~~~

The tests use a dedicated MySQL connection with temporary tables copied from the users structure. Grant CREATE TEMPORARY TABLES on the test database. Test records disappear on disconnect. Use a development database. Browser tests use installed Microsoft Edge and ports 5194 and 5195. Set BROWSER_CHANNEL=chrome to use installed Chrome.

1. Visit /profile signed out and check the redirect to /login. Register in Nepali, try duplicate email and mismatched passwords, then sign in. Refresh /dashboard and confirm the language persists.
2. Visit /admin/dashboard as a public user and expect /unauthorized. Edit your name and change your email with your current password. Switch language and refresh.
3. Sign in from another browser. Change your password and refresh both browsers. Both should require login. Check the old password fails and the new one works. Sign out and reload /profile.
4. Sign in with the local administrator. Check /admin/dashboard, the sidebar and profile. Visiting /dashboard should show access denied. Check /login redirects to the admin dashboard.
5. Check narrow screens, keyboard navigation and Nepali text. Stop the API, refresh and check retry feedback. Restart the API and retry.

## Deployment notes

Use NODE_ENV=production, HTTPS and same-site frontend and API hosts for the Secure, HttpOnly, SameSite=Strict cookie. Configure the web server to serve index.html on client routes. Use an exact HTTPS CLIENT_URL and set VITE_API_URL before building. Requests with a missing Origin or custom header are rejected. See [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

Use a least-privilege database account. Only trusted loopback development allows automatic MySQL public-key retrieval. For production or remote MySQL supply DB_SSL_CA pointing to the trusted CA PEM file, use a DNS hostname matching the server certificate and enforce TLS on MySQL. Keep secrets out of Git. Changing JWT_SECRET invalidates all issued tokens. Rate limits are in memory per process. Suspending an account blocks protected requests. Increment session_version when suspending if previous sessions must stay revoked after reactivation.
