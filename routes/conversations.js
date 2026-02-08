import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as conversationsController from '../controllers/conversationController.js';

const router = express.Router();

router.post('/', authMiddleware, asyncHandler(conversationsController.createNewConversation));
router.get('/', authMiddleware, asyncHandler(conversationsController.getConversations));
router.put('/:id/archive', authMiddleware, asyncHandler(conversationsController.archive));
router.put('/:id/unarchive', authMiddleware, asyncHandler(conversationsController.unarchive));
router.put('/:id/read', authMiddleware, asyncHandler(conversationsController.clearUnread));

export default router;