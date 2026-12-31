const router = require('express').Router()
const { body, validationResult } = require('express-validator')
const { rateLimit } = require('express-rate-limit')
const auth = require('../controllers/authController')
const authenticate = require('../middleware/authMiddleware')
const authorize = require('../middleware/roleMiddleware')

const limit = (count, skipSuccessfulRequests = false) =>
  rateLimit({
    windowMs: 900000,
    limit: count,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Try again later.' },
  })
const sensitive = limit(10, true)
const name = () =>
  body('full_name')
    .isString()
    .bail()
    .trim()
    .custom((v) => [...v].length >= 2 && [...v].length <= 100)
    .withMessage('Enter 2–100 characters')
const email = () =>
  body('email')
    .isString()
    .bail()
    .trim()
    .isEmail()
    .withMessage('Invalid email')
    .isLength({ max: 255 })
    .toLowerCase()
const password = (key, min = 1) =>
  body(key)
    .isString()
    .bail()
    .custom((v) => [...v].length >= min && Buffer.byteLength(v) <= 72)
    .withMessage('Minimum ' + min + ' characters, maximum 72 bytes')
const language = () => body('language').isString().bail().isIn(['en', 'ne'])
function validate(req, res, next) {
  const errors = validationResult(req)
    .array({ onlyFirstError: true })
    .map(({ path, msg }) => ({ path, msg }))
  if (errors.length || Array.isArray(req.body))
    return res.status(400).json({ success: false, message: 'Invalid input', errors })
  next()
}

router.post(
  '/register',
  limit(20),
  name(),
  email(),
  password('password', 8),
  language().optional(),
  body('confirm_password')
    .optional()
    .custom((v, { req }) => v === req.body.password),
  validate,
  auth.register,
)
router.post('/login', limit(10, true), email(), password('password'), validate, auth.login)
router.get('/me', authenticate, auth.getMe)
router.post('/logout', authenticate, auth.logout)
router.put(
  '/profile',
  authenticate,
  sensitive,
  name(),
  email().optional(),
  password('current_password').optional(),
  validate,
  auth.profile,
)
router.put(
  '/password',
  authenticate,
  sensitive,
  password('current_password'),
  password('new_password', 8),
  validate,
  auth.changePassword,
)
router.patch('/language', authenticate, language(), validate, auth.language)
router.get('/user-test', authenticate, authorize('user'), (req, res) =>
  res.json({ success: true, message: 'Public user access granted' }),
)
router.get('/admin-test', authenticate, authorize('admin'), (req, res) =>
  res.json({ success: true, message: 'Administrator access granted' }),
)
module.exports = router
