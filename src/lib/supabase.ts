import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Public Supabase settings, injected by Vite from the environment.
 * Only the public anon key is used in the browser: row level security in
 * Supabase decides who may read drafts or write projects (see supabase/setup.sql).
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True when both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set. */
export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/** The browser Supabase client, or null when the project is not configured yet. */
export function getSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  client ??= createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return client;
}
