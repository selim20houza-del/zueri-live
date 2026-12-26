"use server";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin, supabaseServer } from "@/lib/supabase/server";
import { slugify } from "@/lib/slug";
import { addDays, zurichDateTime } from "@/lib/time";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
/** Ganze Zahl im erlaubten Bereich, sonst null */
const int = (f: FormData, k: string, min: number, max: number) => {
  const n = parseInt(str(f, k), 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

async function adminClient() {
  if (!(await isAdmin())) throw new Error("Nur für Admins");
  const sb = await supabaseServer();
  if (!sb) throw new Error("Keine Datenbank");
  return sb;
}

// Publikum von/bis: vertauschte Angaben drehen
const ageRange = (a: number | null, b: number | null) =>
  a !== null && b !== null && a > b ? { age_from: b, age_to: a } : { age_from: a, age_to: b };

export async function approveSubmission(f: FormData) {
  const sb = await adminClient();
  const id = str(f, "id");
  const { data: s, error } = await sb.from("submissions").select("*").eq("id", id).single();
  if (error || !s) throw new Error("Einreichung nicht gefunden");

  // Ort: bestehenden wählen oder neu anlegen
  let venueId = str(f, "venue_id");
  if (!venueId) {
    const lat = Number(str(f, "lat")), lng = Number(str(f, "lng"));
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) throw new Error("Bitte Koordinaten angeben");
    const { data: v, error: ve } = await sb
      .from("venues")
      .insert({ name: s.venue_name, address: s.venue_address, district: str(f, "district"), lat, lng, stop: str(f, "stop") || null })
      .select("id")
      .single();
    if (ve) throw ve;
    venueId = v.id;
  }

  // Veranstalter: bei Veranstalter-Konten steht er schon fest, sonst aus dem Namen
  const orgSlug = s.organizer_slug || slugify(s.organizer_name);
  if (!s.organizer_slug) {
    await sb.from("organizers").upsert({ slug: orgSlug, name: s.organizer_name, instagram: s.instagram }, { onConflict: "slug", ignoreDuplicates: true });
  }

  // Event
  const endDay = s.end_time < s.start_time ? addDays(s.date, 1) : s.date;
  const price = s.price || "";
  const isFree = !/chf|\d/i.test(price);
  const { data: ev, error: ee } = await sb
    .from("events")
    .insert({
      category: s.category,
      title_de: str(f, "title_de") || s.title,
      title_en: str(f, "title_en"),
      desc_de: str(f, "desc_de") || s.description,
      desc_en: str(f, "desc_en"),
      starts_at: zurichDateTime(s.date, s.start_time),
      ends_at: zurichDateTime(endDay, s.end_time),
      venue_id: venueId,
      organizer_slug: orgSlug,
      price_de: price,
      price_en: str(f, "price_en") || price,
      is_free: isFree,
      genres: s.genres ?? [],
      ticket_url: s.ticket_url,
      // Flyer vom Veranstalter selbst: keine fremde Quelle nötig
      flyer_url: /^https:\/\//.test(str(f, "flyer_url")) ? str(f, "flyer_url") : null,
      status: "published",
      crowd: int(f, "crowd", 1, 4),
      min_age: int(f, "min_age", 0, 30),
      ...ageRange(int(f, "age_from", 10, 99), int(f, "age_to", 10, 99)),
    })
    .select("id")
    .single();
  if (ee) throw ee;

  // Line-up: eine Zeile pro Act, "Name – Rolle"
  const lines = String(s.lineup || "").split("\n").map((l: string) => l.trim()).filter(Boolean);
  for (const [i, line] of lines.entries()) {
    const [name, role = ""] = line.split(/\s+[–-]\s+/);
    const slug = slugify(name);
    if (!slug) continue;
    await sb.from("artists").upsert({ slug, name: name.trim() }, { onConflict: "slug", ignoreDuplicates: true });
    await sb.from("event_artists").insert({ event_id: ev.id, artist_slug: slug, role_de: role.trim(), role_en: role.trim(), position: i });
  }

  await sb.from("submissions").update({ status: "approved", event_id: ev.id }).eq("id", id);
  revalidatePath("/admin");
  revalidatePath("/");
  updateTag("events");
}

export async function rejectSubmission(f: FormData) {
  const sb = await adminClient();
  await sb.from("submissions").update({ status: "rejected" }).eq("id", str(f, "id"));
  revalidatePath("/admin");
}

export async function unpublishEvent(f: FormData) {
  const sb = await adminClient();
  await sb.from("events").update({ status: "rejected" }).eq("id", str(f, "id"));
  revalidatePath("/admin");
  revalidatePath("/");
  updateTag("events");
}

/** Rückblick: wie voll war es wirklich? Speist die Andrang-Muster (crowd_patterns). */
export async function setCrowdActual(f: FormData) {
  const sb = await adminClient();
  const { error } = await sb
    .from("events")
    .update({ crowd_actual: int(f, "crowd_actual", 1, 4), crowd_note: str(f, "crowd_note") || null })
    .eq("id", str(f, "id"));
  if (error) throw error;
  revalidatePath("/admin");
  updateTag("events");
}

/** Zugkraft eines DJs oder Labels setzen (leer = keine Einschätzung) */
export async function setPull(f: FormData) {
  const sb = await adminClient();
  const table = str(f, "kind") === "artist" ? "artists" : str(f, "kind") === "organizer" ? "organizers" : null;
  if (!table) throw new Error("Unbekannte Art");
  const { error } = await sb.from(table).update({ pull: int(f, "pull", 1, 4) }).eq("slug", str(f, "key"));
  if (error) throw error;
  revalidatePath("/admin");
  revalidatePath("/");
  updateTag("events");
}

/** Flyer eines Events setzen oder entfernen (leer = entfernen, z. B. wenn ein Veranstalter das wünscht) */
export async function setFlyer(f: FormData) {
  const sb = await adminClient();
  const url = str(f, "flyer_url");
  const source = str(f, "flyer_source");
  if (url && !/^https:\/\//.test(url)) throw new Error("Flyer-Link muss mit https:// beginnen");
  if (source && !/^https?:\/\//.test(source)) throw new Error("Quelle muss ein Link sein");
  const { error } = await sb.from("events").update({ flyer_url: url || null, flyer_source: url ? source || null : null }).eq("id", str(f, "id"));
  if (error) throw error;
  revalidatePath("/admin");
  revalidatePath("/");
  updateTag("events");
}

/** Profil-Konto freigeben (Club/Label oder DJ/Artist): mit bestehendem Profil verknüpfen oder neues anlegen */
export async function approveOrganizerAccount(f: FormData) {
  const sb = await adminClient();
  const { data: a, error } = await sb.from("organizer_accounts").select("*").eq("id", str(f, "id")).single();
  if (error || !a) throw new Error("Anfrage nicht gefunden");
  const artist = a.kind === "artist";
  const table = artist ? "artists" : "organizers";
  let slug = str(f, artist ? "artist_slug" : "organizer_slug");
  if (!slug) {
    const name = str(f, "new_name") || a.org_name;
    slug = slugify(name);
    if (!slug) throw new Error("Bitte einen Namen angeben");
    // Gibt es das Profil schon, nie still verknüpfen: sonst bekäme das Konto Zugriff auf ein fremdes Profil
    const { data: taken, error: te } = await sb.from(table).select("slug").eq("slug", slug).maybeSingle();
    if (te) throw te;
    if (taken) redirect(`/admin?vergeben=${encodeURIComponent(slug)}`);
    const proof = String(a.proof ?? "").trim();
    const ig = /instagram\.com\/([A-Za-z0-9_.]+)/.exec(proof)?.[1] ?? (/^@?[A-Za-z0-9_.]{2,30}$/.test(proof) ? proof.replace(/^@/, "") : null);
    const web = /^https?:\/\//.test(proof) && !/instagram\.com/.test(proof) ? proof : null;
    const row: Record<string, string | null> = artist
      ? { slug, name, instagram: ig, soundcloud: web && /soundcloud\.com/.test(web) ? web : null }
      : { slug, name, instagram: ig, website: web };
    const { error: oe } = await sb.from(table).insert(row);
    if (oe) throw oe;
  }
  const { error: ue } = await sb.from("organizer_accounts")
    .update({ status: "approved", [artist ? "artist_slug" : "organizer_slug"]: slug, reviewed_at: new Date().toISOString() })
    .eq("id", a.id);
  if (ue) throw ue;
  revalidatePath("/admin");
  updateTag("events");
}

export async function rejectOrganizerAccount(f: FormData) {
  const sb = await adminClient();
  await sb.from("organizer_accounts").update({ status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", str(f, "id"));
  revalidatePath("/admin");
}

/** Freigegebenes Veranstalter-Konto wieder entziehen */
export async function revokeOrganizerAccount(f: FormData) {
  const sb = await adminClient();
  await sb.from("organizer_accounts").update({ status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", str(f, "id"));
  revalidatePath("/admin");
}
