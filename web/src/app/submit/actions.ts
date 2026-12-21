"use server";
import { supabaseServer } from "@/lib/supabase/server";
import { CATEGORIES, GENRES, type Category } from "@/lib/types";
import { cleanInstagram } from "@/lib/instagram-handle";

export type SubmitState = { ok: boolean; error?: string } | null;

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
  };

  const required = [row.contact_name, row.contact_email, row.organizer_name, row.title, row.date, row.start_time, row.end_time, row.venue_name, row.venue_address];
  if (required.some((v) => !v) || f.get("consent") !== "1" || !CATEGORIES.includes(category)) return { ok: false, error: "missing" };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.contact_email)) return { ok: false, error: "email" };
  if (row.ticket_url && !/^https?:\/\//.test(row.ticket_url)) return { ok: false, error: "url" };
  if (row.flyer_url && !/^https:\/\//.test(row.flyer_url)) return { ok: false, error: "flyer" };

  const { error } = await sb.from("submissions").insert(row);
  if (error) return { ok: false, error: "db" };
  return { ok: true };
}
