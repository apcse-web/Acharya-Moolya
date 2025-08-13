import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './database.types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    // This error is expected on the server-side, so we can safely ignore it here.
    // The browser will have the correct variables.
    console.log('Supabase env vars not found for client. This is expected during server-side rendering.');
}

// This client is safe to use in the browser.
export const supabase = createBrowserClient<Database>(supabaseUrl!, supabaseAnonKey!);
