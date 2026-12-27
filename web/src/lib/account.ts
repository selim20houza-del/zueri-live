"use server";
import { currentUser } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";

/**
 * Eigenes Konto löschen, mit allem, was dazugehört. Merkliste, Zusagen, Freunde, Kommentare und Bewertungen
 * hängen am Konto und verschwinden mit ihm (on delete cascade). Hochgeladene Fotos und Videos würden
 * nur vom Konto gelöst, deshalb werden sie hier zuerst entfernt.
 */
export async function deleteMyAccount(confirmed: boolean): Promise<{ ok: boolean; error?: "login" | "admin" }> {
  const [user, db] = [await currentUser(), supabaseService()];
  if (!user || !db) return { ok: false, error: "login" };
  if (confirmed !== true) return { ok: false };

  const { data: profile, error: pe } = await db.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  if (pe) return { ok: false };
  // Das Admin-Konto nicht aus Versehen löschen, sonst kommt niemand mehr in den Admin-Bereich
  if (profile?.is_admin) return { ok: false, error: "admin" };

  const { data: media, error: me } = await db.from("event_media").select("id, path").eq("user_id", user.id);
  if (me) return { ok: false };
  const files = (media ?? []) as { id: string; path: string }[];
  for (let i = 0; i < files.length; i += 100) {
    const part = files.slice(i, i + 100);
    const { error: se } = await db.storage.from("gaeste").remove(part.map((m) => m.path));
    if (se) return { ok: false };
    const { error: de } = await db.from("event_media").delete().in("id", part.map((m) => m.id));
    if (de) return { ok: false };
  }

  const { data: crews } = await db.from("crew_members").select("crew_id").eq("user_id", user.id);
  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) return { ok: false };

  // Crews, in denen jetzt niemand mehr ist, auch löschen
  for (const { crew_id } of (crews ?? []) as { crew_id: string }[]) {
    const { count, error: ce } = await db.from("crew_members").select("user_id", { count: "exact", head: true }).eq("crew_id", crew_id);
    if (!ce && count === 0) await db.from("crews").delete().eq("id", crew_id);
  }
  return { ok: true };
}
