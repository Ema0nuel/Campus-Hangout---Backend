import { io } from 'socket.io-client';

const token = process.env.TEST_TOKEN || 'your-jwt-token-here';

const socket = io('http://localhost:5000', {
    auth: { token },
    reconnection: true,
});

socket.on('connect', () => {
    console.log('✓ Socket connected');

    // Join conversation
    socket.emit('conversation:join', { conversationId: 'conv-123' }, (res) => {
        console.log('Joined conversation:', res);
    });

    // Send message
    setTimeout(() => {
        socket.emit(
            'message:send',
            {
                conversationId: 'conv-123',
                content: 'Hello!',
                receiverId: 'user-456',
            },
            (res) => {
                console.log('Message sent:', res);
            }
        );
    }, 500);

    // Start typing
    setTimeout(() => {
        socket.emit('typing:start', { conversationId: 'conv-123' }, (res) => {
            console.log('Typing started:', res);
        });
    }, 1000);

    // Stop typing
    setTimeout(() => {
        socket.emit('typing:stop', { conversationId: 'conv-123' }, (res) => {
            console.log('Typing stopped:', res);
        });
    }, 2000);
});

socket.on('message:received', (message) => {
    console.log('New message:', message);
});

socket.on('typing:start', (data) => {
    console.log(`User ${data.userId} is typing...`);
});

socket.on('user:online', (data) => {
    console.log(`User ${data.userId} came online`);
});

socket.on('error', (error) => {
    console.error('Socket error:', error);
});

socket.on('disconnect', () => {
    console.log('✗ Socket disconnected');
});

// Keep alive for 10 seconds
setTimeout(() => socket.disconnect(), 10000);