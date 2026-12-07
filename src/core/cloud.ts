import { createClient } from "@supabase/supabase-js";
const env = (import.meta as ImportMeta & { env: Record<string, string> }).env;
export const cloud =
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;
// Never use a service-role key here. All data access is constrained by RLS.
