import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  // Gracefully inform during development without crashing module import
  console.warn(
    '[Supabase Client] VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables are missing. ' +
    'Please configure them in your local .env file when ready to connect to Supabase.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
);
