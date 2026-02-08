import { Server } from 'socket.io';
import { socketAuthMiddleware, withAuth } from './middleware/socketAuth.js';
import { withRateLimit } from './middleware/rateLimiter.js';
import { updateUserStatus } from './services/auth/authService.js';
import { sendMessage, markMessagesAsRead } from './services/message/messageService.js';

const typingTimers = new Map();

export const initializeSocket = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
            credentials: true,
            methods: ['GET', 'POST'],
        },
        transports: ['websocket', 'polling'],
    });

    io.use(socketAuthMiddleware);

    io.on('connection', (socket) => {
        console.log(`[Socket ${socket.id}] User ${socket.userId} connected`);

        // Update status to online
        updateUserStatus(socket.userId, 'online');
        socket.broadcast.emit('user:online', { userId: socket.userId });

        // ============================================
        // EVENT: Join conversation room
        // ============================================

        socket.on('conversation:join', (data, callback) => {
            const { conversationId } = data;

            if (!conversationId) {
                if (callback) callback({ error: 'conversationId required' });
                return;
            }

            socket.join(`conversation:${conversationId}`);
            console.log(`[Socket ${socket.id}] Joined room: conversation:${conversationId}`);

            if (callback) callback({ success: true });
        });

        // ============================================
        // EVENT: Leave conversation room
        // ============================================

        socket.on('conversation:leave', (data, callback) => {
            const { conversationId } = data;

            if (!conversationId) {
                if (callback) callback({ error: 'conversationId required' });
                return;
            }

            socket.leave(`conversation:${conversationId}`);
            console.log(`[Socket ${socket.id}] Left room: conversation:${conversationId}`);

            if (callback) callback({ success: true });
        });

        // ============================================
        // EVENT: Send message (rate limited)
        // ============================================

        socket.on(
            'message:send',
            withRateLimit(socket, 'msg', 30, 60000, async (data, callback) => {
                const { conversationId, content, receiverId } = data;

                if (!conversationId || !content || !receiverId) {
                    if (callback) callback({ error: 'Missing required fields' });
                    return;
                }

                try {
                    const message = await sendMessage(
                        socket.userId,
                        receiverId,
                        conversationId,
                        content
                    );

                    // Broadcast to conversation room
                    io.to(`conversation:${conversationId}`).emit('message:received', {
                        ...message,
                        sender: { id: socket.userId },
                    });

                    if (callback) callback({ success: true, messageId: message.id });
                } catch (error) {
                    console.error('Message send error:', error);
                    if (callback) callback({ error: error.message });
                }
            })
        );

        // ============================================
        // EVENT: User typing
        // ============================================

        socket.on(
            'typing:start',
            withRateLimit(socket, 'typing', 5, 1000, async (data, callback) => {
                const { conversationId } = data;

                if (!conversationId) {
                    if (callback) callback({ error: 'conversationId required' });
                    return;
                }

                // Clear previous typing timer
                const timerKey = `${socket.userId}:${conversationId}`;
                if (typingTimers.has(timerKey)) {
                    clearTimeout(typingTimers.get(timerKey));
                }

                // Broadcast typing event
                socket.to(`conversation:${conversationId}`).emit('typing:start', {
                    userId: socket.userId,
                });

                // Auto-stop typing after 3 seconds of inactivity
                const timer = setTimeout(() => {
                    socket.to(`conversation:${conversationId}`).emit('typing:stop', {
                        userId: socket.userId,
                    });
                    typingTimers.delete(timerKey);
                }, 3000);

                typingTimers.set(timerKey, timer);

                if (callback) callback({ success: true });
            })
        );

        // ============================================
        // EVENT: Stop typing
        // ============================================

        socket.on('typing:stop', (data, callback) => {
            const { conversationId } = data;

            if (!conversationId) {
                if (callback) callback({ error: 'conversationId required' });
                return;
            }

            const timerKey = `${socket.userId}:${conversationId}`;
            if (typingTimers.has(timerKey)) {
                clearTimeout(typingTimers.get(timerKey));
                typingTimers.delete(timerKey);
            }

            socket.to(`conversation:${conversationId}`).emit('typing:stop', {
                userId: socket.userId,
            });

            if (callback) callback({ success: true });
        });

        // ============================================
        // EVENT: Message read receipt
        // ============================================

        socket.on(
            'message:read',
            withRateLimit(socket, 'read', 20, 10000, async (data, callback) => {
                const { conversationId, messageIds } = data;

                if (!conversationId || !Array.isArray(messageIds)) {
                    if (callback) callback({ error: 'Missing required fields' });
                    return;
                }

                try {
                    await markMessagesAsRead(messageIds, socket.userId);

                    socket.to(`conversation:${conversationId}`).emit('message:read', {
                        userId: socket.userId,
                        messageIds,
                    });

                    if (callback) callback({ success: true });
                } catch (error) {
                    console.error('Mark as read error:', error);
                    if (callback) callback({ error: error.message });
                }
            })
        );

        // ============================================
        // EVENT: Disconnect
        // ============================================

        socket.on('disconnect', () => {
            console.log(`[Socket ${socket.id}] User ${socket.userId} disconnected`);

            updateUserStatus(socket.userId, 'offline');
            socket.broadcast.emit('user:offline', { userId: socket.userId });

            // Cleanup typing timers
            typingTimers.forEach((timer, key) => {
                if (key.startsWith(socket.userId)) {
                    clearTimeout(timer);
                    typingTimers.delete(key);
                }
            });
        });
    });

    return io;
};

export default initializeSocket;