import "server-only";
import type { supabaseService } from "@/lib/supabase/service";

type Db = NonNullable<ReturnType<typeof supabaseService>>;

/** So lange bleiben hochgeladene, aber nirgends verwendete Flyer aus dem Einreich-Formular liegen */
const KEEP_DAYS = 7;

/**
 * Löscht Flyer im Ordner «einreichungen/», die älter als KEEP_DAYS sind und weder in einer
 * Einreichung noch in einem Event stehen. Läuft einmal am Tag mit der Büro-Runde.
 * Flyer im Ordner «admin/» bleiben immer.
 */
export async function cleanupFlyers(db: Db): Promise<{ removed: number }> {
  const bucket = db.storage.from("flyers");
  const cutoff = Date.now() - KEEP_DAYS * 86400000;
  const { data: folders, error } = await bucket.list("einreichungen", { limit: 1000 });
  if (error || !folders) return { removed: 0 };

  const old: string[] = [];
  for (const f of folders) {
    if (f.id) continue; // nur Unterordner (Ordner haben keine id)
    const { data: files } = await bucket.list(`einreichungen/${f.name}`, { limit: 1000 });
    for (const file of files ?? []) {
      const created = new Date(file.created_at ?? 0).getTime();
      if (file.id && created < cutoff) old.push(`einreichungen/${f.name}/${file.name}`);
    }
  }
  if (!old.length) return { removed: 0 };

  const urls = old.map((p) => bucket.getPublicUrl(p).data.publicUrl);
  const used = new Set<string>();
  for (let i = 0; i < urls.length; i += 100) {
    const chunk = urls.slice(i, i + 100);
    const [{ data: subs }, { data: evs }] = await Promise.all([
      db.from("submissions").select("flyer_url").in("flyer_url", chunk),
      db.from("events").select("flyer_url").in("flyer_url", chunk),
    ]);
    for (const r of [...(subs ?? []), ...(evs ?? [])] as { flyer_url: string | null }[]) if (r.flyer_url) used.add(r.flyer_url);
  }
  const remove = old.filter((_, i) => !used.has(urls[i]));
  for (let i = 0; i < remove.length; i += 100) await bucket.remove(remove.slice(i, i + 100));
  return { removed: remove.length };
}
