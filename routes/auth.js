import express from 'express';
import { validatePhoneBody, validateUserUpdate } from '../middleware/validation.js';
import { authMiddleware } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as authController from '../controllers/authController.js';

const router = express.Router();

router.post('/register', validatePhoneBody, asyncHandler(authController.register));
router.put('/profile', authMiddleware, validateUserUpdate, asyncHandler(authController.updateProfile));
router.get('/profile/:id', asyncHandler(authController.getProfile));
router.get('/validate', authMiddleware, asyncHandler(authController.validateToken));

export default router;