
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const authenticate = async (req, res, next) => {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }

    let decoded;

    try {
        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired token'
        });
    }

    try {
        const [users] = await db.execute(
            `SELECT user_id, full_name, email,
                    role, language, status
             FROM users
             WHERE user_id = ?`,
            [decoded.user_id]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'User not found'
            });
        }

        if (users[0].status !== 'active') {
            return res.status(403).json({
                success: false,
                message: 'Your account has been suspended'
            });
        }

        req.user = users[0];

        next();

    } catch (error) {
        console.error('Authentication error:', error.code);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = authenticate;
