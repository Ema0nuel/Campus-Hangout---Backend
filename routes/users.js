import express from 'express';
import { validateUserUpdate } from '../middleware/validation.js';
import { authMiddleware } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as usersController from '../controllers/usersController.js';

const router = express.Router();

router.get('/search', authMiddleware, asyncHandler(usersController.searchUserByPhone));
router.get('/:id', authMiddleware, asyncHandler(usersController.getUser));
router.put('/:id', authMiddleware, validateUserUpdate, asyncHandler(usersController.updateUserProfile));

export default router;