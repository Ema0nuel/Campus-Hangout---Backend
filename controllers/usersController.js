import { getUserById, updateUser, findUserByPhone } from '../services/user/userService.js';

export const getUser = async (req, res, next) => {
    try {
        const userId = req.params.id;
        const user = await getUserById(userId);

        res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        next(error);
    }
};

export const updateUserProfile = async (req, res, next) => {
    try {
        const userId = req.userId;
        const updates = req.validatedUpdate;

        const updatedUser = await updateUser(userId, updates);

        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            user: updatedUser,
        });
    } catch (error) {
        next(error);
    }
};

export const searchUserByPhone = async (req, res, next) => {
    try {
        const { phone_number } = req.query;

        if (!phone_number) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'phone_number query parameter is required',
            });
        }

        const user = await findUserByPhone(phone_number);

        if (!user) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'User not found',
            });
        }

        res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        next(error);
    }
};