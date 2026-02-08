import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';  // ← CORRECT IMPORT (was missing in my version)
import dotenv from 'dotenv';
import http from 'http';

// Routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import conversationRoutes from './routes/conversations.js';
import messageRoutes from './routes/messages.js';

// Socket
import initializeSocket from './socketServer.js';

// Middleware
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// ═══════════════════════════════════════════════════════════════════════════════
// MIDDLEWARE
// ═══════════════════════════════════════════════════════════════════════════════

// CORS Configuration - FIX 1: Accept CORS_ORIGIN from env with fallback
app.use(cors({
    origin: (origin, callback) => {
        const allowedOrigins = [
            'http://localhost:3000',
            'http://localhost:5000',
            process.env.CORS_ORIGIN || 'http://localhost:3000',
        ];

        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else if (NODE_ENV === 'development') {
            // Allow all in dev
            callback(null, true);
        } else {
            // Reject in production if not whitelisted
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body Parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Rate Limiting - FIX 2: Ensure proper configuration for production
const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => NODE_ENV === 'development' || req.path === '/health', // Skip health checks
    keyGenerator: (req) => {
        // Use X-Forwarded-For from Render proxy
        return req.headers['x-forwarded-for'] || req.ip;
    },
});

app.use('/api/', limiter);

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        environment: NODE_ENV,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        version: '1.0.0',
    });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not Found',
        message: 'Endpoint does not exist',
        path: req.path,
        method: req.method,
    });
});

// Error Handler (Last middleware)
app.use(errorHandler);

// ═══════════════════════════════════════════════════════════════════════════════
// SOCKET.IO & HTTP SERVER
// ═══════════════════════════════════════════════════════════════════════════════

const httpServer = http.createServer(app);
initializeSocket(httpServer);

// ═══════════════════════════════════════════════════════════════════════════════
// SERVER START
// ═══════════════════════════════════════════════════════════════════════════════

httpServer.listen(PORT, '0.0.0.0', () => {  // FIX 3: Bind to 0.0.0.0 for Render
    const banner = `
╔════════════════════════════════════════════════╗
║     Campus Hangout Backend Server              ║
║     Environment: ${NODE_ENV.padEnd(28)} ║
║     Port: ${PORT.toString().padEnd(35)} ║
║     HTTP: http://localhost:${PORT}             ║
║     WebSocket: ws://localhost:${PORT}          ║
╚════════════════════════════════════════════════╝
    `;
    console.log(banner);
    console.log(`Server started at ${new Date().toISOString()}`);
    console.log(`Node version: ${process.version}`);
    console.log(`Environment: ${NODE_ENV}`);
});

// Graceful Shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    httpServer.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT received. Shutting down gracefully...');
    httpServer.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});

// Unhandled Rejection Handler
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});