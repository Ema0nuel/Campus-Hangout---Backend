class RateLimiter {
    constructor() {
        this.requests = new Map();
    }

    isLimited(key, limit = 10, windowMs = 60000) {
        const now = Date.now();
        const userRequests = this.requests.get(key) || [];
        const validRequests = userRequests.filter((ts) => now - ts < windowMs);

        if (validRequests.length >= limit) return true;

        validRequests.push(now);
        this.requests.set(key, validRequests);
        return false;
    }

    reset(key) {
        this.requests.delete(key);
    }

    cleanup(windowMs = 60000) {
        const now = Date.now();
        for (const [key, requests] of this.requests.entries()) {
            const valid = requests.filter((ts) => now - ts < windowMs);
            if (valid.length === 0) {
                this.requests.delete(key);
            } else {
                this.requests.set(key, valid);
            }
        }
    }
}

const limiter = new RateLimiter();
setInterval(() => limiter.cleanup(), 5 * 60 * 1000);

export const rateLimitMessages = (req, res, next) => {
    const userId = req.userId;
    if (!userId) {
        return res.status(401).json({ error: 'User authentication required' });
    }

    if (limiter.isLimited(`msg:${userId}`, 30, 60000)) {
        return res.status(429).json({
            error: 'Too Many Requests',
            message: 'Max 30 messages per minute',
            retryAfter: 60,
        });
    }

    next();
};

export const rateLimitAuth = (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress;

    if (limiter.isLimited(`auth:${ip}`, 5, 15 * 60 * 1000)) {
        return res.status(429).json({
            error: 'Too Many Requests',
            message: 'Max 5 auth attempts per 15 minutes',
            retryAfter: 15 * 60,
        });
    }

    next();
};

export const withRateLimit = (socket, prefix, limit, windowMs, handler) => {
    return async (data, callback) => {
        const key = `socket:${socket.userId}:${prefix}`;

        if (limiter.isLimited(key, limit, windowMs)) {
            const error = {
                error: 'Rate limit exceeded',
                message: `Max ${limit} events per ${windowMs / 1000}s`,
            };
            if (typeof callback === 'function') callback(error);
            else socket.emit('error', error);
            return;
        }

        try {
            await handler(data, callback);
        } catch (error) {
            console.error('Handler error:', error);
            if (typeof callback === 'function') callback({ error: error.message });
        }
    };
};

export { limiter };