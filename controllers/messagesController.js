import {
    sendMessage,
    getMessagesByConversation,
    markMessagesAsRead,
    deleteMessage,
} from '../services/message/messageService.js';

export const send = async (req, res, next) => {
    try {
        const senderId = req.userId;
        const { content, receiver_id, conversation_id } = req.body;

        if (!conversation_id) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'conversation_id is required',
            });
        }

        const message = await sendMessage(senderId, receiver_id, conversation_id, content);

        res.status(201).json({
            success: true,
            message,
        });
    } catch (error) {
        next(error);
    }
};

export const getMessages = async (req, res, next) => {
    try {
        const conversationId = req.params.conversationId;
        const limit = req.query.limit ? parseInt(req.query.limit) : 50;
        const offset = req.query.offset ? parseInt(req.query.offset) : 0;

        const messages = await getMessagesByConversation(conversationId, limit, offset);

        res.status(200).json({
            success: true,
            messages,
        });
    } catch (error) {
        next(error);
    }
};

export const markAsRead = async (req, res, next) => {
    try {
        const receiverId = req.userId;
        const { message_ids } = req.body;

        if (!Array.isArray(message_ids) || message_ids.length === 0) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'message_ids must be a non-empty array',
            });
        }

        await markMessagesAsRead(message_ids, receiverId);

        res.status(200).json({
            success: true,
            message: 'Messages marked as read',
        });
    } catch (error) {
        next(error);
    }
};

export const remove = async (req, res, next) => {
    try {
        const userId = req.userId;
        const messageId = req.params.id;

        await deleteMessage(messageId, userId);

        res.status(200).json({
            success: true,
            message: 'Message deleted',
        });
    } catch (error) {
        next(error);
    }
};