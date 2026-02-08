import supabase from '../supabase/supabaseClient.js';

export const getUserById = async (userId) => {
    const { data, error } = await supabase
        .from('users')
        .select('id, phone_number, name, email, avatar_url, status, last_seen')
        .eq('id', userId)
        .single();

    if (error) throw new Error(`User not found: ${error.message}`);
    return data;
};

export const updateUser = async (userId, updates) => {
    const { data, error } = await supabase
        .from('users')
        .update({ ...updates, updated_at: new Date() })
        .eq('id', userId)
        .select()
        .single();

    if (error) throw new Error(`Failed to update user: ${error.message}`);
    return data;
};

export const findUserByPhone = async (phoneNumber) => {
    const { data, error } = await supabase
        .from('users')
        .select('id, phone_number, name, avatar_url, status')
        .eq('phone_number', phoneNumber)
        .eq('is_active', true)
        .single();

    if (error && error.code !== 'PGRST116') {
        throw new Error('Database query failed');
    }

    return data || null;
};