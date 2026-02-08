import supabase from '../supabase/supabaseClient.js';
import { generateToken } from './tokenService.js';

export const registerUser = async (phoneNumber) => {
    // Check if user exists
    const { data: existing, error: checkError } = await supabase
        .from('users')
        .select('id')
        .eq('phone_number', phoneNumber)
        .single();

    if (existing) {
        return { user: existing, isNew: false };
    }

    if (checkError && checkError.code !== 'PGRST116') {
        throw new Error('Database query failed');
    }

    // Insert new user
    const { data: newUser, error: insertError } = await supabase
        .from('users')
        .insert([{ phone_number: phoneNumber }])
        .select()
        .single();

    if (insertError) throw new Error(`Failed to register user: ${insertError.message}`);

    return { user: newUser, isNew: true };
};

export const updateUserProfile = async (userId, { name, email, avatar_url }) => {
    const { data, error } = await supabase
        .from('users')
        .update({ name, email, avatar_url, updated_at: new Date() })
        .eq('id', userId)
        .select()
        .single();

    if (error) throw new Error(`Failed to update profile: ${error.message}`);
    return data;
};

export const fetchUserById = async (userId) => {
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

    if (error) throw new Error(`User not found: ${error.message}`);
    return data;
};

export const updateUserStatus = async (userId, status) => {
    const { data, error } = await supabase
        .from('users')
        .update({ status, last_seen: new Date() })
        .eq('id', userId);

    if (error) console.error('Failed to update status:', error.message);
    return data;
};