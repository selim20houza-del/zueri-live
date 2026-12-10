import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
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

export async function currentUser() {
  const sb = await supabaseServer();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export async function isAdmin() {
  const sb = await supabaseServer();
  if (!sb) return false;
  const { data } = await sb.auth.getUser();
  if (!data.user) return false;
  const { data: p } = await sb.from("profiles").select("is_admin").eq("id", data.user.id).maybeSingle();
  return Boolean(p?.is_admin);
}
