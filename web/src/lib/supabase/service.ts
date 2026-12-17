import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

/**
 * Datenbank-Zugang mit dem geheimen Server-Schlüssel (umgeht Row Level Security).
 * Nur auf dem Server verwenden, nur nach eigener Berechtigungsprüfung (Admin oder Cron-Passwort).
 */
export function supabaseService() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
