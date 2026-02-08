import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';
const TOKEN_EXPIRY = '7d';

/**
 * Generate JWT token for user
 */
export const generateToken = (userId, payload = {}) => {
    try {
        const token = jwt.sign(
            { userId, ...payload },
            JWT_SECRET,
            { expiresIn: TOKEN_EXPIRY }
        );
        return token;
    } catch (error) {
        console.error('Token generation failed:', error);
        throw new Error('Failed to generate authentication token');
    }
};

/**
 * Verify JWT token
 */
export const verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        if (error.name === 'TokenExpiredError') throw new Error('Token expired');
        if (error.name === 'JsonWebTokenError') throw new Error('Invalid token');
        throw new Error('Token verification failed');
    }
};

/**
 * Extract token from Authorization header
 */
export const extractTokenFromHeader = (authHeader) => {
    if (!authHeader) return null;
    const [scheme, token] = authHeader.split(' ');
    return scheme === 'Bearer' ? token : null;
};