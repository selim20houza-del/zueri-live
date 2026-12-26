import "server-only";
import { headers } from "next/headers";
import type { supabaseService } from "@/lib/supabase/service";

type Db = NonNullable<ReturnType<typeof supabaseService>>;

/**
 * Tageslimit pro Besucher ohne Login, gezählt nach IP-Adresse (die Datenbank speichert nur einen Hash).
 * «unknown»: nicht zählbar, z. B. lokal oder bevor Migration 0028 eingespielt ist.
 */
export async function takeVisitorLimit(db: Db, kind: "submit" | "flyer", max: number): Promise<"ok" | "many" | "unknown"> {
  // Vercel setzt x-real-ip selbst, Besucher können den Wert nicht fälschen
  const ip = (await headers()).get("x-real-ip");
  if (!ip) return "unknown";
  const { data, error } = await db.rpc("rate_take", { p_kind: kind, p_ip: ip, p_max: max });
  if (error || data === null) return "unknown";
  return data ? "ok" : "many";
}
