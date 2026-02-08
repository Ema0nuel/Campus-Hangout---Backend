import { generateToken } from '../services/auth/tokenService.js';
import { registerUser, updateUserProfile, fetchUserById } from '../services/auth/authService.js';

export const register = async (req, res, next) => {
    try {
        const phoneNumber = req.validatedPhone;
        const { user, isNew } = await registerUser(phoneNumber);

        const token = generateToken(user.id, { phone: phoneNumber });

        res.status(isNew ? 201 : 200).json({
            success: true,
            message: isNew ? 'User registered successfully' : 'User already exists',
            user: {
                id: user.id,
                phone_number: user.phone_number,
                name: user.name,
                email: user.email,
                avatar_url: user.avatar_url,
            },
            token,
            isNew,
        });
    } catch (error) {
        next(error);
    }
};

export const updateProfile = async (req, res, next) => {
    try {
        const userId = req.userId;
        const updates = req.validatedUpdate;

        const updatedUser = await updateUserProfile(userId, updates);

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            user: {
                id: updatedUser.id,
                name: updatedUser.name,
                email: updatedUser.email,
                avatar_url: updatedUser.avatar_url,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const getProfile = async (req, res, next) => {
    try {
        const userId = req.params.id || req.userId;
        const user = await fetchUserById(userId);

        res.status(200).json({
            success: true,
            user: {
                id: user.id,
                phone_number: user.phone_number,
                name: user.name,
                email: user.email,
                avatar_url: user.avatar_url,
                status: user.status,
                last_seen: user.last_seen,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const validateToken = async (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Token is valid',
        userId: req.userId,
    });
};