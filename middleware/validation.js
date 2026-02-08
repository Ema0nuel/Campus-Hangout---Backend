export const validatePhoneBody = (req, res, next) => {
    const { phone_number } = req.body;

    if (!phone_number) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'phone_number is required',
        });
    }

    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    const cleaned = String(phone_number).replace(/\s/g, '');

    if (!phoneRegex.test(cleaned)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid phone number format. Use E.164 format (e.g., +1234567890)',
        });
    }

    req.validatedPhone = cleaned;
    next();
};

export const validateMessageBody = (req, res, next) => {
    const { content, receiver_id } = req.body;

    if (!content || typeof content !== 'string' || content.trim() === '') {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'content is required and must be non-empty',
        });
    }

    if (!receiver_id) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'receiver_id is required',
        });
    }

    if (content.length > 5000) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Message must be less than 5000 characters',
        });
    }

    req.validatedMessage = {
        content: content.trim(),
        receiver_id,
    };

    next();
};

export const validateUserUpdate = (req, res, next) => {
    const { name, email, avatar_url } = req.body;
    const errors = {};

    if (name !== undefined) {
        if (typeof name !== 'string' || name.trim() === '') {
            errors.name = 'Name must be non-empty string';
        } else if (name.length > 255) {
            errors.name = 'Name must be less than 255 characters';
        }
    }

    if (email !== undefined) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            errors.email = 'Invalid email format';
        }
    }

    if (avatar_url !== undefined) {
        if (!String(avatar_url).startsWith('http')) {
            errors.avatar_url = 'avatar_url must be valid URL';
        }
    }

    if (Object.keys(errors).length > 0) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Validation failed',
            errors,
        });
    }

    req.validatedUpdate = {
        ...(name && { name: name.trim() }),
        ...(email && { email }),
        ...(avatar_url && { avatar_url }),
    };

    next();
};