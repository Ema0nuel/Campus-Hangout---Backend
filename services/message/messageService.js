import supabase from '../supabase/supabaseClient.js';

export const sendMessage = async (senderId, receiverId, conversationId, content) => {
    // Validation
    if (!content || content.trim().length === 0) {
        throw new Error('content is required and must be non-empty');
    }

    if (content.length > 5000) {
        throw new Error('content must be 5000 characters or less');
    }

    if (!conversationId || !receiverId) {
        throw new Error('conversation_id and receiver_id are required');
    }

    try {
        // Insert message - ONLY fields that exist in schema
        const { data, error } = await supabase
            .from('messages')
            .insert([
                {
                    sender_id: senderId,
                    receiver_id: receiverId,
                    conversation_id: conversationId,
                    content: content.trim(),
                    message_type: 'text',
                    is_read: false,
                },
            ])
            .select()
            .single();

        if (error) {
            throw new Error(error.message);
        }

        return data;
    } catch (error) {
        throw new Error(`Failed to send message: ${error.message}`);
    }
};

export const getMessagesByConversation = async (conversationId, limit = 50, offset = 0) => {
    try {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', conversationId)
            .is('deleted_at', null) // Only fetch non-deleted messages
            .order('created_at', { ascending: true })
            .range(offset, offset + limit - 1);

        if (error) {
            throw new Error(error.message);
        }

        return data || [];
    } catch (error) {
        throw new Error(`Failed to fetch messages: ${error.message}`);
    }
};

export const markMessagesAsRead = async (messageIds, receiverId) => {
    try {
        const now = new Date().toISOString();

        const { error } = await supabase
            .from('messages')
            .update({
                is_read: true,
                read_at: now,
            })
            .in('id', messageIds)
            .eq('receiver_id', receiverId)
            .is('deleted_at', null);

        if (error) {
            throw new Error(error.message);
        }

        return { success: true };
    } catch (error) {
        throw new Error(`Failed to mark messages as read: ${error.message}`);
    }
};

export const deleteMessage = async (messageId, userId) => {
    try {
        // Soft delete: set deleted_at timestamp
        const { error } = await supabase
            .from('messages')
            .update({ deleted_at: new Date().toISOString() })
            .eq('id', messageId)
            .eq('sender_id', userId);

        if (error) {
            throw new Error(error.message);
        }

        return { success: true };
    } catch (error) {
        throw new Error(`Failed to delete message: ${error.message}`);
    }
};

export const getMessageById = async (messageId) => {
    try {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('id', messageId)
            .is('deleted_at', null)
            .single();

        if (error) {
            throw new Error(error.message);
        }

        return data;
    } catch (error) {
        throw new Error(`Failed to fetch message: ${error.message}`);
    }
};

export const searchMessages = async (conversationId, searchTerm) => {
    try {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', conversationId)
            .ilike('content', `%${searchTerm}%`)
            .is('deleted_at', null)
            .order('created_at', { ascending: false });

        if (error) {
            throw new Error(error.message);
        }

        return data || [];
    } catch (error) {
        throw new Error(`Failed to search messages: ${error.message}`);
    }
};