import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase Client Template (Browser-safe anon key only).
 *
 * To connect to your real Supabase project:
 * 1. Create a project at https://supabase.com
 * 2. Run the SQL script in `/supabase/schema.sql` inside the Supabase SQL Editor.
 * 3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to your environment variables.
 *    (Never expose your Supabase `service_role` key in client-side code.)
 *
 * When these variables are missing, the app automatically falls back to `localStorage`
 * so the public storefront and hidden `#/admin` dashboard work immediately in preview mode.
 */

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured =
  supabaseUrl.length > 0 &&
  supabaseAnonKey.length > 0 &&
  /^https?:\/\//i.test(supabaseUrl);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
