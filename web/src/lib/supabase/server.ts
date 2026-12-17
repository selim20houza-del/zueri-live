import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { SUPABASE_KEY, SUPABASE_URL, hasSupabase } from "./env";

export async function supabaseServer() {
  if (!hasSupabase) return null;
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // In Server Components darf man keine Cookies setzen; der Proxy erneuert die Session.
        }
      },
    },
  });
}

/**
 * Öffentlicher Client ohne Login-Cookies, für Daten, die alle sehen dürfen (veröffentlichte Events).
 * Damit lassen sich die Abfragen zwischenspeichern (siehe lib/data.ts).
 */
export function supabasePublic() {
  if (!hasSupabase) return null;
  return createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Eingeloggter Nutzer (nur die ID), einmal pro Seitenaufruf. getClaims prüft das Login-Token
 * lokal (mit den öffentlichen Schlüsseln von Supabase) statt jedes Mal beim Auth-Server nachzufragen.
 */
export const currentUser = cache(async (): Promise<{ id: string } | null> => {
  const sb = await supabaseServer();
  if (!sb) return null;
  const { data } = await sb.auth.getClaims();
  const id = data?.claims?.sub;
  return id ? { id } : null;
});

/** Ist der eingeloggte Nutzer Admin? Einmal pro Seitenaufruf. */
export const isAdmin = cache(async (): Promise<boolean> => {
  const user = await currentUser();
  if (!user) return false;
  const sb = await supabaseServer();
  const { data: p } = await sb!.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  return Boolean(p?.is_admin);
});
