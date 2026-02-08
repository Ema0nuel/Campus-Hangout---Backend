import {
    createConversation,
    getRecentConversations,
    archiveConversation,
    unarchiveConversation,
    resetUnreadCount,
} from '../services/conversation/conversationService.js';

export const createNewConversation = async (req, res, next) => {
    try {
        const userId = req.userId;
        const { participant_id } = req.body;

        if (!participant_id) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'participant_id is required',
            });
        }

        if (userId === participant_id) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Cannot create conversation with yourself',
            });
        }

        const conversation = await createConversation(userId, participant_id);

        res.status(201).json({
            success: true,
            message: 'Conversation created',
            conversation,
        });
    } catch (error) {
        next(error);
    }
};

export const getConversations = async (req, res, next) => {
    try {
        const userId = req.userId;
        const limit = req.query.limit ? parseInt(req.query.limit) : 20;

        const conversations = await getRecentConversations(userId, limit);

        res.status(200).json({
            success: true,
            conversations,
        });
    } catch (error) {
        next(error);
    }
};

export const archive = async (req, res, next) => {
    try {
        const userId = req.userId;
        const conversationId = req.params.id;

        await archiveConversation(conversationId, userId);

        res.status(200).json({
            success: true,
            message: 'Conversation archived',
        });
    } catch (error) {
        next(error);
    }
};

export const unarchive = async (req, res, next) => {
    try {
        const userId = req.userId;
        const conversationId = req.params.id;

        await unarchiveConversation(conversationId, userId);

        res.status(200).json({
            success: true,
            message: 'Conversation unarchived',
        });
    } catch (error) {
        next(error);
    }
};

export const clearUnread = async (req, res, next) => {
    try {
        const userId = req.userId;
        const conversationId = req.params.id;

        await resetUnreadCount(conversationId, userId);

        res.status(200).json({
            success: true,
            message: 'Unread count cleared',
        });
    } catch (error) {
        next(error);
    }
};