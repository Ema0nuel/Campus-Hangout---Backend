import { verifyToken } from '../services/auth/tokenService.js';

export const socketAuthMiddleware = (socket, next) => {
    try {
        const token = socket.handshake.auth.token;

        if (!token) {
            console.warn(`[Socket ${socket.id}] Missing auth token`);
            return next(new Error('Authentication token required'));
        }

        try {
            const decoded = verifyToken(token);
            socket.userId = decoded.userId;
            socket.user = decoded;
            console.log(`[Socket ${socket.id}] Authenticated: ${socket.userId}`);
            next();
        } catch (error) {
            console.warn(`[Socket ${socket.id}] Token verification failed: ${error.message}`);
            return next(new Error(error.message));
        }
    } catch (error) {
        console.error('Socket auth middleware error:', error);
        return next(new Error('Authentication failed'));
    }
};

export const withAuth = (handler) => {
    return (data, callback) => {
        try {
            handler(data, callback);
        } catch (error) {
            console.error('Socket event error:', error);
            if (typeof callback === 'function') {
                callback({ error: error.message });
            }
        }
    };
};