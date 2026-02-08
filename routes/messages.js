import express from 'express';
import { validateMessageBody } from '../middleware/validation.js';
import { authMiddleware } from '../middleware/auth.js';
import { rateLimitMessages } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as messagesController from '../controllers/messagesController.js';

const router = express.Router();

router.post('/send', authMiddleware, rateLimitMessages, validateMessageBody, asyncHandler(messagesController.send));
router.get('/:conversationId', authMiddleware, asyncHandler(messagesController.getMessages));
router.put('/read', authMiddleware, asyncHandler(messagesController.markAsRead));
router.delete('/:id', authMiddleware, asyncHandler(messagesController.remove));

export default router;