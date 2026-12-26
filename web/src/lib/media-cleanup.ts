import "server-only";
import type { supabaseService } from "@/lib/supabase/service";

type Db = NonNullable<ReturnType<typeof supabaseService>>;

const DAY = 86400000;

/**
 * Räumt den Speicher «gaeste» auf (einmal am Tag mit der Büro-Runde):
 * - abgebrochene Uploads (nie fertig gemeldet, älter als 1 Tag): Datei und Eintrag löschen
 * - abgelehnte Uploads: Datei nochmals löschen, weil der Upload-Link nach dem Ablehnen noch kurz gilt
 */
export async function cleanupMedia(db: Db): Promise<{ removed: number }> {
  const before = new Date(Date.now() - DAY).toISOString();
  const [{ data: open }, { data: rejected }] = await Promise.all([
    db.from("event_media").select("id, path").eq("uploaded", false).eq("status", "pending").lt("created_at", before).limit(500),
    db.from("event_media").select("path").eq("status", "rejected").lt("created_at", before)
      .gte("created_at", new Date(Date.now() - 8 * DAY).toISOString()).limit(500),
  ]);
  const paths = [...(open ?? []), ...(rejected ?? [])].map((m: { path: string }) => m.path);
  let removed = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const { data, error } = await db.storage.from("gaeste").remove(paths.slice(i, i + 100));
    if (error) throw error;
    removed += data?.length ?? 0;
  }
  if (open?.length) await db.from("event_media").delete().in("id", open.map((m: { id: string }) => m.id));
  return { removed };
}
