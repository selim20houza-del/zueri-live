export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
/** Ohne Supabase-Zugangsdaten läuft die App mit Beispieldaten (Demo-Modus). */
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);
