import { io } from 'socket.io-client';
import axios from 'axios';

// Configuration
const API_URL = 'http://localhost:5000';
const WS_URL = 'http://localhost:5000';

// Test data storage
let testData = {
    user1: { id: null, token: null, socket: null },
    user2: { id: null, token: null, socket: null },
    conversation: { id: null },
    messages: [],
    events: [],
};

// Color logging
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    dim: '\x1b[2m',
    cyan: '\x1b[36m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    red: '\x1b[31m',
    magenta: '\x1b[35m',
    blue: '\x1b[34m',
};

const log = (color, label, message, data = '') => {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = `${colors[color]}${colors.bright}[${timestamp}]${colors.reset}`;
    const labelStr = `${colors[color]}${colors.bright}${label}${colors.reset}`;
    console.log(`${prefix} ${labelStr} ${message}${data}`);
};

const logEvent = (color, event, socket, data) => {
    const entry = { timestamp: new Date(), event, socket, data };
    testData.events.push(entry);
    log(color, `EVENT`, `${event} → ${socket}`, ` ${JSON.stringify(data).slice(0, 50)}`);
};

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 1: User Registration & Setup
// ═══════════════════════════════════════════════════════════════════════════════

const registerUsers = async () => {
    log('cyan', 'PHASE 1', 'Registering two test users...\n');

    try {
        // Register User 1
        const res1 = await axios.post(`${API_URL}/api/auth/register`, {
            phone_number: '+1' + Math.random().toString().slice(2, 11),
        });

        testData.user1.id = res1.data.user.id;
        testData.user1.token = res1.data.token;

        log('green', 'USER 1', `Registered: ${testData.user1.id.slice(0, 8)}...`);
        log('green', 'TOKEN 1', `${testData.user1.token.slice(0, 30)}...`);

        // Register User 2
        const res2 = await axios.post(`${API_URL}/api/auth/register`, {
            phone_number: '+1' + Math.random().toString().slice(2, 11),
        });

        testData.user2.id = res2.data.user.id;
        testData.user2.token = res2.data.token;

        log('green', 'USER 2', `Registered: ${testData.user2.id.slice(0, 8)}...`);
        log('green', 'TOKEN 2', `${testData.user2.token.slice(0, 30)}...`);
        console.log('');
    } catch (error) {
        log('red', 'ERROR', `Registration failed: ${error.message}`);
        process.exit(1);
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 2: Create Conversation
// ═══════════════════════════════════════════════════════════════════════════════

const createConversation = async () => {
    log('cyan', 'PHASE 2', 'Creating conversation between users...\n');

    try {
        const res = await axios.post(
            `${API_URL}/api/conversations`,
            { participant_id: testData.user2.id },
            { headers: { Authorization: `Bearer ${testData.user1.token}` } }
        );

        testData.conversation.id = res.data.conversation.id;
        log('green', 'CONVERSATION', `Created: ${testData.conversation.id.slice(0, 8)}...`);
        console.log('');
    } catch (error) {
        log('red', 'ERROR', `Conversation creation failed: ${error.message}`);
        process.exit(1);
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 3: Connect Socket.IO Clients
// ═══════════════════════════════════════════════════════════════════════════════

const connectSockets = async () => {
    log('cyan', 'PHASE 3', 'Connecting Socket.IO clients...\n');

    return new Promise((resolve) => {
        let connectedCount = 0;

        // Connect User 1 Socket
        testData.user1.socket = io(WS_URL, {
            auth: { token: testData.user1.token },
            reconnection: true,
        });

        testData.user1.socket.on('connect', () => {
            log('green', 'SOCKET 1', `Connected: ${testData.user1.socket.id.slice(0, 8)}...`);
            connectedCount++;
            if (connectedCount === 2) {
                console.log('');
                resolve();
            }
        });

        testData.user1.socket.on('error', (error) => {
            log('red', 'SOCKET 1 ERROR', error);
        });

        testData.user1.socket.on('disconnect', () => {
            log('yellow', 'SOCKET 1', 'Disconnected');
        });

        // Connect User 2 Socket
        testData.user2.socket = io(WS_URL, {
            auth: { token: testData.user2.token },
            reconnection: true,
        });

        testData.user2.socket.on('connect', () => {
            log('green', 'SOCKET 2', `Connected: ${testData.user2.socket.id.slice(0, 8)}...`);
            connectedCount++;
            if (connectedCount === 2) {
                console.log('');
                resolve();
            }
        });

        testData.user2.socket.on('error', (error) => {
            log('red', 'SOCKET 2 ERROR', error);
        });

        testData.user2.socket.on('disconnect', () => {
            log('yellow', 'SOCKET 2', 'Disconnected');
        });
    });
};

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 4: Setup Event Listeners
// ═══════════════════════════════════════════════════════════════════════════════

const setupEventListeners = () => {
    log('cyan', 'PHASE 4', 'Setting up event listeners...\n');

    // User 1 Listeners
    testData.user1.socket.on('message:received', (msg) => {
        testData.messages.push(msg);
        logEvent('magenta', 'message:received', 'USER 1', {
            from: msg.sender_id.slice(0, 8),
            content: msg.content.slice(0, 40),
        });
    });

    testData.user1.socket.on('typing:start', (data) => {
        logEvent('yellow', 'typing:start', 'USER 1', {
            user: data.userId.slice(0, 8),
        });
    });

    testData.user1.socket.on('typing:stop', (data) => {
        logEvent('yellow', 'typing:stop', 'USER 1', {
            user: data.userId.slice(0, 8),
        });
    });

    testData.user1.socket.on('message:read', (data) => {
        logEvent('blue', 'message:read', 'USER 1', {
            user: data.userId.slice(0, 8),
            messageCount: data.messageIds.length,
        });
    });

    testData.user1.socket.on('user:online', (data) => {
        logEvent('green', 'user:online', 'USER 1', {
            user: data.userId.slice(0, 8),
        });
    });

    testData.user1.socket.on('user:offline', (data) => {
        logEvent('red', 'user:offline', 'USER 1', {
            user: data.userId.slice(0, 8),
        });
    });

    // User 2 Listeners
    testData.user2.socket.on('message:received', (msg) => {
        testData.messages.push(msg);
        logEvent('magenta', 'message:received', 'USER 2', {
            from: msg.sender_id.slice(0, 8),
            content: msg.content.slice(0, 40),
        });
    });

    testData.user2.socket.on('typing:start', (data) => {
        logEvent('yellow', 'typing:start', 'USER 2', {
            user: data.userId.slice(0, 8),
        });
    });

    testData.user2.socket.on('typing:stop', (data) => {
        logEvent('yellow', 'typing:stop', 'USER 2', {
            user: data.userId.slice(0, 8),
        });
    });

    testData.user2.socket.on('message:read', (data) => {
        logEvent('blue', 'message:read', 'USER 2', {
            user: data.userId.slice(0, 8),
            messageCount: data.messageIds.length,
        });
    });

    testData.user2.socket.on('user:online', (data) => {
        logEvent('green', 'user:online', 'USER 2', {
            user: data.userId.slice(0, 8),
        });
    });

    testData.user2.socket.on('user:offline', (data) => {
        logEvent('red', 'user:offline', 'USER 2', {
            user: data.userId.slice(0, 8),
        });
    });

    log('green', 'LISTENERS', 'All event listeners registered\n');
};

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 5: Test Events
// ═══════════════════════════════════════════════════════════════════════════════

const testEvents = async () => {
    log('cyan', 'PHASE 5', 'Testing real-time events...\n');

    // Step 1: Join conversation rooms
    log('blue', 'STEP 1', 'Joining conversation rooms...');
    await new Promise((resolve) => {
        testData.user1.socket.emit(
            'conversation:join',
            { conversationId: testData.conversation.id },
            (res) => {
                logEvent('blue', 'conversation:join', 'USER 1', { success: res.success });
                resolve();
            }
        );
    });

    await new Promise((resolve) => {
        testData.user2.socket.emit(
            'conversation:join',
            { conversationId: testData.conversation.id },
            (res) => {
                logEvent('blue', 'conversation:join', 'USER 2', { success: res.success });
                resolve();
            }
        );
    });

    await new Promise((r) => setTimeout(r, 500));
    console.log('');

    // Step 2: User 1 sends message
    log('blue', 'STEP 2', 'User 1 sends message...');
    await new Promise((resolve) => {
        testData.user1.socket.emit(
            'message:send',
            {
                conversationId: testData.conversation.id,
                content: 'Hello User 2! Testing real-time messaging 👋',
                receiverId: testData.user2.id,
            },
            (res) => {
                if (res.error) {
                    log('red', 'MESSAGE SEND ERROR', res.error);
                } else {
                    logEvent('green', 'message:send', 'USER 1', {
                        messageId: res.messageId.slice(0, 8),
                    });
                }
                resolve();
            }
        );
    });

    await new Promise((r) => setTimeout(r, 500));
    console.log('');

    // Step 3: User 2 sends reply
    log('blue', 'STEP 3', 'User 2 sends reply...');
    await new Promise((resolve) => {
        testData.user2.socket.emit(
            'message:send',
            {
                conversationId: testData.conversation.id,
                content: 'Hi User 1! Got your message 😊',
                receiverId: testData.user1.id,
            },
            (res) => {
                if (res.error) {
                    log('red', 'MESSAGE SEND ERROR', res.error);
                } else {
                    logEvent('green', 'message:send', 'USER 2', {
                        messageId: res.messageId.slice(0, 8),
                    });
                }
                resolve();
            }
        );
    });

    await new Promise((r) => setTimeout(r, 500));
    console.log('');

    // Step 4: Typing indicators
    log('blue', 'STEP 4', 'Testing typing indicators...');

    testData.user1.socket.emit('typing:start', {
        conversationId: testData.conversation.id,
    });

    await new Promise((r) => setTimeout(r, 1500));

    testData.user1.socket.emit('typing:stop', {
        conversationId: testData.conversation.id,
    });

    await new Promise((r) => setTimeout(r, 500));
    console.log('');

    // Step 5: Read receipts
    log('blue', 'STEP 5', 'Testing read receipts...');

    if (testData.messages.length > 0) {
        const messageIds = testData.messages.map((m) => m.id);

        await new Promise((resolve) => {
            testData.user2.socket.emit(
                'message:read',
                {
                    conversationId: testData.conversation.id,
                    messageIds,
                },
                (res) => {
                    if (res.error) {
                        log('red', 'READ RECEIPT ERROR', res.error);
                    } else {
                        logEvent('blue', 'message:read', 'USER 2', {
                            messageCount: messageIds.length,
                        });
                    }
                    resolve();
                }
            );
        });
    } else {
        log('yellow', 'STEP 5', 'No messages to mark as read');
    }

    await new Promise((r) => setTimeout(r, 500));
    console.log('');
};

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 6: Verify in Database
// ═══════════════════════════════════════════════════════════════════════════════

const verifyDatabase = async () => {
    log('cyan', 'PHASE 6', 'Database verification queries...\n');

    log('blue', 'SQL 1', 'Check users created:');
    console.log(
        `SELECT id, phone_number, status, last_seen FROM users WHERE id IN ('${testData.user1.id}', '${testData.user2.id}');`
    );
    console.log('');

    log('blue', 'SQL 2', 'Check messages sent:');
    console.log(`SELECT id, sender_id, receiver_id, content, is_read, created_at FROM messages WHERE conversation_id = '${testData.conversation.id}' ORDER BY created_at DESC;`);
    console.log('');

    log('blue', 'SQL 3', 'Check read status:');
    console.log(`SELECT id, content, is_read, read_at FROM messages WHERE conversation_id = '${testData.conversation.id}' ORDER BY created_at DESC;`);
    console.log('');

    log('blue', 'SQL 4', 'Check conversation:');
    console.log(`SELECT id, user_id, participant_id, unread_count, is_archived, last_message_preview FROM conversations WHERE id = '${testData.conversation.id}';`);
    console.log('');
};

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 7: Test Summary
// ═══════════════════════════════════════════════════════════════════════════════

const printSummary = () => {
    log('cyan', '════════════════════════════════════════════════', '');
    log('green', '✅ TESTS COMPLETE', '');
    log('cyan', '════════════════════════════════════════════════', '');
    console.log('');

    log('yellow', 'SUMMARY', '');
    log('blue', 'User 1 ID', testData.user1.id);
    log('blue', 'User 2 ID', testData.user2.id);
    log('blue', 'Conversation ID', testData.conversation.id);
    log('blue', 'Total Messages', testData.messages.length);
    log('blue', 'Total Events', testData.events.length);
    console.log('');

    log('yellow', 'EVENTS FIRED', '');
    const eventCounts = {};
    testData.events.forEach((e) => {
        eventCounts[e.event] = (eventCounts[e.event] || 0) + 1;
    });
    Object.entries(eventCounts).forEach(([event, count]) => {
        log('blue', 'EVENT', `${event}: ${count}x`);
    });
    console.log('');

    log('yellow', 'NEXT STEPS', '');
    log('blue', 'STEP 1', 'Run verification SQL queries in Supabase dashboard');
    log('blue', 'STEP 2', 'Confirm messages have is_read flags updated');
    log('blue', 'STEP 3', 'Verify user status changed to online/offline');
    log('blue', 'STEP 4', 'Build frontend with Socket.IO client library');
    console.log('');
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN EXECUTION
// ═══════════════════════════════════════════════════════════════════════════════

const main = async () => {
    console.log('');
    log('cyan', '═══════════════════════════════════════════════', '');
    log('cyan', 'Campus Hangout Socket.IO Test Suite', '');
    log('cyan', '═══════════════════════════════════════════════', '');
    console.log('');

    try {
        await registerUsers();
        await createConversation();
        await connectSockets();
        setupEventListeners();
        await testEvents();
        verifyDatabase();
        printSummary();

        // Close sockets after 3 seconds
        setTimeout(() => {
            testData.user1.socket.disconnect();
            testData.user2.socket.disconnect();
            process.exit(0);
        }, 3000);
    } catch (error) {
        log('red', 'FATAL ERROR', error.message);
        process.exit(1);
    }
};

main();