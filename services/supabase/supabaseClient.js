import { createClient } from '@supabase/supabase-js';

let supabase = null;

const initializeSupabase = () => {
    if (supabase) return supabase;

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceRoleKey) {
        throw new Error(
            `Missing required environment variables:\n` +
            `SUPABASE_URL: ${supabaseUrl ? '✓' : '✗'}\n` +
            `SUPABASE_SERVICE_ROLE_KEY: ${supabaseServiceRoleKey ? '✓' : '✗'}`
        );
    }

    supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    });

    return supabase;
};

// Lazy-load: only validate and initialize when actually used
export default new Proxy({}, {
    get: (target, prop) => {
        const client = initializeSupabase();
        return client[prop];
    },
});