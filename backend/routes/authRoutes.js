
const express = require('express');
const { body } = require('express-validator');
const { rateLimit } = require('express-rate-limit');
const { register,login,getMe, logout } = require('../controllers/authController');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');

const router = express.Router();

const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many requests. Please try again later.'
    }
});

router.post(
    '/register',
    registerLimiter,
    [
        body('full_name')
            .isString()
            .bail()
            .trim()
            .isLength({ min: 2, max: 100 })
            .withMessage('Full name must contain 2–100 characters'),

        body('email')
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage('Enter a valid email address')
            .bail()
            .isLength({ max: 255 })
            .toLowerCase(),

        body('password')
            .isString()
            .bail()
            .isLength({ min: 8 })
            .withMessage('Password must contain at least 8 characters')
            .bail()
            .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
            .withMessage('Password must not exceed 72 bytes')
    ],
    register
);

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many login attempts. Try again later.'
    }
});

router.post(
    '/login',
    loginLimiter,
    [
        body('email')
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage('Enter a valid email address')
            .toLowerCase(),

        body('password')
            .isString()
            .bail()
            .notEmpty()
            .withMessage('Password is required')
            .bail()
            .custom(value =>
                Buffer.byteLength(value, 'utf8') <= 72
            )
            .withMessage('Invalid password length')
    ],
    login
);


// Authenticated user profile
router.get('/me', authenticate, getMe);

// Logout
router.post('/logout', logout);

// Public user access test
router.get(
    '/user-test',
    authenticate,
    authorize('user'),
    (req, res) => {
        res.json({
            success: true,
            message: 'Public user access granted'
        });
    }
);

// Administrator access test
router.get(
    '/admin-test',
    authenticate,
    authorize('admin'),
    (req, res) => {
        res.json({
            success: true,
            message: 'Administrator access granted'
        });
    }
);


module.exports = router;
