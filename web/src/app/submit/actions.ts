"use server";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";
import { takeVisitorLimit } from "@/lib/visitor-limit";
import { CATEGORIES, GENRES, type Category } from "@/lib/types";
import { cleanInstagram } from "@/lib/instagram-handle";

export type SubmitState = { ok: boolean; error?: string } | null;

/** Einreichungen ohne Login pro Person und Tag (gleiche Zahl wie in Migration 0028) */
const PER_PERSON = 10;

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);

export async function submitEvent(_prev: SubmitState, f: FormData): Promise<SubmitState> {
  const sb = await supabaseServer();
  if (!sb) return { ok: false, error: "demo" };

  const category = str(f, "category") as Category;
  const row = {
    contact_name: str(f, "contact_name", 120),
    contact_email: str(f, "contact_email", 200),
    organizer_name: str(f, "organizer_name", 120),
    category,
    title: str(f, "title", 140),
    description: str(f, "description", 2000),
    date: str(f, "date", 10),
    start_time: str(f, "start_time", 5),
    end_time: str(f, "end_time", 5),
    venue_name: str(f, "venue_name", 140),
    venue_address: str(f, "venue_address", 200),
    price: str(f, "price", 60),
    lineup: str(f, "lineup", 1000),
    genres: f.getAll("genres").map(String).filter((g) => GENRES.includes(g)),
    ticket_url: str(f, "ticket_url", 300) || null,
    instagram: cleanInstagram(str(f, "instagram", 120)) || null,
    flyer_url: str(f, "flyer_url", 500) || null,
    // Mit Login: wer eingereicht hat (sieht dann den Stand). Mit Veranstalter-Konto: für welchen Veranstalter
    // (die Datenbank lässt nur eigene Veranstalter zu, siehe Migration 0023).
    user_id: (await currentUser())?.id ?? null,
    organizer_slug: str(f, "organizer_slug", 100) || null,
  };

  const required = [row.contact_name, row.contact_email, row.organizer_name, row.title, row.date, row.start_time, row.end_time, row.venue_name, row.venue_address];
  if (required.some((v) => !v) || f.get("consent") !== "1" || !CATEGORIES.includes(category)) return { ok: false, error: "missing" };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.contact_email)) return { ok: false, error: "email" };
  if (row.ticket_url && !/^https?:\/\//.test(row.ticket_url)) return { ok: false, error: "url" };
  if (row.flyer_url && !/^https:\/\//.test(row.flyer_url)) return { ok: false, error: "flyer" };

  // Ohne Login: Limit pro Person zählen und dann mit dem Server-Schlüssel speichern. Alles, was sonst die
  // Policy «anyone can submit» sicherstellt, ist hier fest: offen, kein Event, kein Konto, kein Veranstalter-Profil.
  const service = row.user_id ? null : supabaseService();
  const limit = service ? await takeVisitorLimit(service, "submit", PER_PERSON) : "unknown";
  if (limit === "many") return { ok: false, error: "many" };
  if (service && limit === "ok") {
    const { error } = await service.from("submissions").insert({ ...row, user_id: null, organizer_slug: null, status: "pending", event_id: null });
    return error ? { ok: false, error: "db" } : { ok: true };
  }

  let { error } = await sb.from("submissions").insert(row);
  // Migration 0023 noch nicht eingespielt (Spalten fehlen): ohne die neuen Angaben speichern
  if (error?.code === "PGRST204" && !row.organizer_slug) {
    const { user_id: _u, organizer_slug: _o, ...old } = row;
    void _u; void _o;
    ({ error } = await sb.from("submissions").insert(old));
  }
  if (error) return { ok: false, error: error.message.includes("too many") ? "many" : "db" };
  return { ok: true };
}
