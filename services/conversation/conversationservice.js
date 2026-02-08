import supabase from '../supabase/supabaseClient.js';
import { v4 as uuidv4 } from 'uuid';

export const createConversation = async (userId, participantId) => {
    // Check if conversation exists
    const { data: existing } = await supabase
        .from('conversations')
        .select('id')
        .or(
            `and(user_id.eq.${userId},participant_id.eq.${participantId}),and(user_id.eq.${participantId},participant_id.eq.${userId})`
        )
        .limit(1)
        .single();

    if (existing) return existing;

    // Create bidirectional conversations
    const conversationId = uuidv4();
    const now = new Date();

    const { error } = await supabase.from('conversations').insert([
        {
            id: conversationId,
            user_id: userId,
            participant_id: participantId,
            created_at: now,
            updated_at: now,
        },
        {
            id: uuidv4(),
            user_id: participantId,
            participant_id: userId,
            created_at: now,
            updated_at: now,
        },
    ]);

    if (error) throw new Error(`Failed to create conversation: ${error.message}`);

    return { id: conversationId };
};

export const getRecentConversations = async (userId, limit = 20) => {
    const { data, error } = await supabase
        .from('conversations')
        .select(
            `
            id,
            participant_id,
            last_message_preview,
            last_message_at,
            unread_count,
            is_archived,
            users:participant_id(id, name, avatar_url, status)
            `
        )
        .eq('user_id', userId)
        .eq('is_archived', false)
        .order('last_message_at', { ascending: false })
        .limit(limit);

    if (error) throw new Error(`Failed to fetch conversations: ${error.message}`);
    return data || [];
};

export const archiveConversation = async (conversationId, userId) => {
    const { error } = await supabase
        .from('conversations')
        .update({ is_archived: true, updated_at: new Date() })
        .eq('id', conversationId)
        .eq('user_id', userId);

    if (error) throw new Error(`Failed to archive conversation: ${error.message}`);
};

export const unarchiveConversation = async (conversationId, userId) => {
    const { error } = await supabase
        .from('conversations')
        .update({ is_archived: false, updated_at: new Date() })
        .eq('id', conversationId)
        .eq('user_id', userId);

    if (error) throw new Error(`Failed to unarchive conversation: ${error.message}`);
};

export const resetUnreadCount = async (conversationId, userId) => {
    const { error } = await supabase
        .from('conversations')
        .update({ unread_count: 0, updated_at: new Date() })
        .eq('id', conversationId)
        .eq('user_id', userId);

    if (error) throw new Error(`Failed to reset unread count: ${error.message}`);
};