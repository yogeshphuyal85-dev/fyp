const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { validationResult } = require('express-validator');

const register = async (req, res) => {
    console.log('Received fields:', Object.keys(req.body || {}));
    try {
        // Validate input
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array({ onlyFirstError: true })
                    .map(({ path, msg }) => ({ path, msg }))
            });
        }

        const { full_name, email, password } = req.body;

        // Check whether email already exists
        const [existingUsers] = await db.execute(
            'SELECT user_id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email is already registered'
            });
        }

        // Hash the password
        const passwordHash = await bcrypt.hash(password, 12);

        // Save the new user
        const [result] = await db.execute(
            `INSERT INTO users
            (full_name, email, password_hash, role, language, status)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [full_name, email, passwordHash, 'user', 'en', 'active']
        );

        return res.status(201).json({
            success: true,
            message: 'Registration successful',
            user: {
                user_id: result.insertId,
                full_name,
                email,
                role: 'user'
            }
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Email is already registered'
            });
        }

        console.error('Registration error:', error.code);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

const login = async (req, res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array({ onlyFirstError: true })
                    .map(({ path, msg }) => ({ path, msg }))
            });
        }

        const { email, password } = req.body;

        // Find the registered user
        const [users] = await db.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const user = users[0];

        // Compare passwords
        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Check account status
        if (user.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: 'Your account has been suspended'
            });
        }

        // Generate JWT
        const token = jwt.sign(
            {
                user_id: user.user_id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: '1d'
            }
        );

        // Store JWT in an HTTP-only cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000,
            path: '/'
        });

        return res.status(200).json({
            success: true,
            message: 'Login successful',
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role,
                language: user.language
            }
        });

    } catch (error) {
        console.error('Login error:', error.code || error.name);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Get currently authenticated user
const getMe = (req, res) => {
    return res.status(200).json({
        success: true,
        user: req.user
    });
};

// Logout user
const logout = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/'
    });

    return res.status(200).json({
        success: true,
        message: 'Logout successful'
    });
};


module.exports = { register, login, getMe, logout};
