import { verifyToken, extractTokenFromHeader } from '../services/auth/tokenService.js';

export const authMiddleware = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'Missing authorization header',
            });
        }

        const token = extractTokenFromHeader(authHeader);

        if (!token) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'Invalid authorization header format. Use: Bearer <token>',
            });
        }

        try {
            const decoded = verifyToken(token);
            req.userId = decoded.userId;
            req.user = decoded;
            next();
        } catch (error) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: error.message,
            });
        }
    } catch (error) {
        console.error('Auth middleware error:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authentication check failed',
        });
    }
};

export const optionalAuthMiddleware = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const token = extractTokenFromHeader(authHeader);

        if (token) {
            try {
                const decoded = verifyToken(token);
                req.userId = decoded.userId;
                req.user = decoded;
            } catch (error) {
                console.warn('Optional auth failed, proceeding as anonymous');
            }
        }

        next();
    } catch (error) {
        console.error('Optional auth middleware error:', error);
        next();
    }
};