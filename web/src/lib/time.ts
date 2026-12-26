import type { Lang } from "./types";

export const TZ = "Europe/Zurich";

/**
 * Einen Intl.DateTimeFormat zu erstellen ist langsam, ihn zu benutzen nicht. Bei über 100 Events in der
 * Liste macht das viel aus, deshalb wird jeder Formatierer nur einmal erstellt.
 */
const formatters = new Map<string, Intl.DateTimeFormat>();
function fmt(locale: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(opts);
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { timeZone: TZ, ...opts });
    formatters.set(key, f);
  }
  return f;
}

/** Kalendertag in Zürich als YYYY-MM-DD */
export function zurichDay(d: Date = new Date()): string {
  return fmt("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

function offsetFor(day: string): string {
  // Offset (z. B. +01:00) von Zürich am Mittag dieses Tages
  const probe = new Date(day + "T12:00:00Z");
  const name = fmt("en-US", { timeZoneName: "longOffset" })
    .formatToParts(probe)
    .find((p) => p.type === "timeZoneName")?.value;
  const m = name?.match(/GMT([+-]\d{2}:\d{2})/);
  return m ? m[1] : "+01:00";
}

export function addDays(day: string, n: number): string {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** ISO-Zeit für "heute + offset Tage, HH:MM" in Zürcher Zeit */
export function zurichISO(dayOffset: number, hhmm: string): string {
  const day = addDays(zurichDay(), dayOffset);
  return `${day}T${hhmm}:00${offsetFor(day)}`;
}

/** Wie viele Tage liegt das Event ab heute (Zürich)? */
export function dayOffset(iso: string): number {
  const a = new Date(zurichDay() + "T12:00:00Z").getTime();
  const b = new Date(zurichDay(new Date(iso)) + "T12:00:00Z").getTime();
  return Math.round((b - a) / 86400000);
}

export function timeOf(iso: string): string {
  return fmt("de-CH", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function weekday(iso: string): number {
  const w = fmt("en-US", { weekday: "short" }).format(new Date(iso));
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(w);
}

const loc = (lang: Lang) => (lang === "de" ? "de-CH" : "en-GB");

export function dayLabel(iso: string, lang: Lang): string {
  const o = dayOffset(iso);
  if (o === 0) return lang === "de" ? "Heute" : "Today";
  if (o === 1) return lang === "de" ? "Morgen" : "Tomorrow";
  return fmt(loc(lang), { weekday: "long" }).format(new Date(iso));
}

/** Kurz: "Heute", "Morgen" oder Wochentag ("Fr.") */
export function dayShort(iso: string, lang: Lang): string {
  const o = dayOffset(iso);
  if (o === 0 || o === 1) return dayLabel(iso, lang);
  return fmt(loc(lang), { weekday: "short" }).format(new Date(iso));
}

export function dateShort(iso: string, lang: Lang): string {
  return fmt(loc(lang), { weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
}

export function dateLong(iso: string, lang: Lang): string {
  const o = dayOffset(iso);
  const s = fmt(loc(lang), { weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
  return o === 0 || o === 1 ? `${dayLabel(iso, lang)}, ${s}` : s;
}

/** Langes Datum ohne «Heute»/«Morgen», für Bilder, die zwischengespeichert werden */
export function dateNoToday(iso: string): string {
  return fmt("de-CH", { weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
}

/** "2026-12-12" + "23:00" in Zürcher Zeit als ISO-String */
export function zurichDateTime(day: string, hhmm: string): string {
  return `${day}T${hhmm}:00${offsetFor(day)}`;
}

/** Ist das Ende schon vorbei? */
export function isOver(endsAt: string, now: number = Date.now()): boolean {
  return new Date(endsAt).getTime() <= now;
}

/** Ende eines Events: nur Uhrzeit, bei mehrtägigen Events (über 24 h) mit Datum, z. B. «So., 3. Jan., 23:00» */
export function untilOf(startIso: string, endIso: string, lang: Lang): string {
  const long = new Date(endIso).getTime() - new Date(startIso).getTime() > 24 * 3600 * 1000;
  return long ? `${dateShort(endIso, lang)}, ${timeOf(endIso)}` : timeOf(endIso);
}
