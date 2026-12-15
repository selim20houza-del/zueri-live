// Erzeugt supabase/seed.sql aus den Beispieldaten in src/lib/seed.ts.
// Ausführen: npx tsx scripts/gen-seed.ts
import { writeFileSync } from "node:fs";
import { ARTISTS, ORGANIZERS, VENUES, seedEvents } from "../src/lib/seed";
import { dayOffset, timeOf } from "../src/lib/time";

const q = (v: unknown) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a: string[]) => `array[${a.map(q).join(",")}]::text[]`;
const at = (iso: string) =>
  `(((now() at time zone 'Europe/Zurich')::date + ${dayOffset(iso)}) + time '${timeOf(iso)}') at time zone 'Europe/Zurich'`;

const out: string[] = ["-- Beispieldaten (erfunden). Daten relativ zu heute.", "begin;"];
for (const v of Object.values(VENUES))
  out.push(`insert into venues (id,name,address,district,lat,lng,stop) values (${q(v.id)},${q(v.name)},${q(v.address)},${q(v.district)},${v.lat},${v.lng},${q(v.stop)}) on conflict (id) do nothing;`);
for (const o of Object.values(ORGANIZERS))
  out.push(`insert into organizers (slug,name,about_de,about_en,website,instagram) values (${q(o.slug)},${q(o.name)},${q(o.about.de)},${q(o.about.en)},${q(o.website)},${q(o.instagram)}) on conflict (slug) do nothing;`);
for (const a of Object.values(ARTISTS))
  out.push(`insert into artists (slug,name,genres,origin,bio_de,bio_en,instagram) values (${q(a.slug)},${q(a.name)},${arr(a.genres)},${q(a.origin)},${q(a.bio.de)},${q(a.bio.en)},${q(a.instagram)}) on conflict (slug) do nothing;`);
for (const e of seedEvents()) {
  const id = "sample-" + e.id;
  out.push(`insert into events (id,category,title_de,title_en,desc_de,desc_en,starts_at,ends_at,venue_id,organizer_slug,price_de,price_en,is_free,genres,details,status,going_base,crowd,age_from,age_to,min_age) values (${q(id)},${q(e.category)},${q(e.title.de)},${q(e.title.en)},${q(e.description.de)},${q(e.description.en)},${at(e.startsAt)},${at(e.endsAt)},${q(e.venue.id)},${q(e.organizer.slug)},${q(e.price.de)},${q(e.price.en)},${e.isFree},${arr(e.genres)},${q(JSON.stringify(e.details))}::jsonb,'published',${e.going},${e.crowd ?? "null"},${e.ageFrom ?? "null"},${e.ageTo ?? "null"},${e.minAge ?? "null"}) on conflict (id) do nothing;`);
  e.lineup.forEach((l, i) =>
    out.push(`insert into event_artists (event_id,artist_slug,role_de,role_en,position) values (${q(id)},${q(l.artist.slug)},${q(l.role.de)},${q(l.role.en)},${i}) on conflict do nothing;`),
  );
}
out.push("commit;");
writeFileSync("supabase/seed.sql", out.join("\n") + "\n");
console.log(`seed.sql: ${out.length} Zeilen`);
