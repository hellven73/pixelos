import {appById} from "./registry";
import { createClient } from "@supabase/supabase-js";
// Public project configuration; this is not a service-role credential.
const env = (import.meta as ImportMeta & { env: Record<string, string> }).env;
export const pixelIDPortal = appById("pixelid").launchUrl!;
export const pixelID = createClient(
  env.VITE_PIXELID_URL || "https://lgnlijjtpwkqoavkddhb.supabase.co",
  env.VITE_PIXELID_PUBLISHABLE_KEY ||
    "sb_publishable_jZ0usWSUj9FTHBfkAht7TQ_jkFdSkmS",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      flowType: "pkce",
      detectSessionInUrl: false,
      storageKey: "pixelid-session",
    },
  },
);

export const pixelBrowserOwnerOnly = env.VITE_PIXELBROWSER_OWNER_ONLY === "true";
export const pixelBrowserOwnerEmail = (env.VITE_PIXELBROWSER_OWNER_EMAIL || "").trim().toLowerCase();

export async function isPixelBrowserOwner() {
  if (!pixelBrowserOwnerOnly) return true;
  if (!pixelBrowserOwnerEmail) return false;
  const { data } = await pixelID.auth.getUser();
  return (data.user?.email || "").toLowerCase() === pixelBrowserOwnerEmail;
}
