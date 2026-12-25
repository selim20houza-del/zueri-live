// Hot-Ranking und Alters-Empfehlung.
// Grundlage: kuratierte Einschätzung pro Event (crowd, age_from/age_to, min_age),
// dazu wie viele Leute hingehen oder das Event gemerkt haben.
import type { EventCard } from "./types";

/** Der DJ / Act mit der grössten Zugkraft im Line-up (oder null) */
export function topArtist(e: EventCard) {
  let best: EventCard["lineup"][number]["artist"] | null = null;
  for (const { artist } of e.lineup) if (artist.pull && (!best || artist.pull > (best.pull ?? 0))) best = artist;
  return best;
}

/**
 * Zugkraft des Abends aus Label und Line-up. Das Label zählt am meisten (Wunsch des Gründers:
 * «das Label entscheidet, wie voll es wird»). Ein starker DJ hebt ein schwächeres Label an,
 * zieht aber höchstens bis knapp unter seinen eigenen Wert.
 */
export function eventPull(e: EventCard): number | null {
  const org = e.organizer.pull ?? null;
  const dj = topArtist(e)?.pull ?? null;
  if (org === null) return dj;
  if (dj === null || dj <= org) return org;
  return Math.min(4, org + (dj - org) * 0.5);
}

/** Kult-Label (Zugkraft 5), z. B. Warehouse oder Sanapa. Nur Labels können Kult sein, DJs nicht. */
export const isCult = (e: EventCard) => (e.organizer.pull ?? 0) >= 5;

/**
 * Die 4. Flamme («Legendär») ist absichtlich fast unmöglich: nur ein Kult-Label
 * an einem Abend, der als «sehr voll» eingeschätzt ist oder es wirklich war.
 */
export function isLegend(e: EventCard): boolean {
  return isCult(e) && Math.max(e.crowd ?? 0, e.crowdActual ?? 0) >= 4;
}

const PTS = [15, 40, 65, 85];
/** Punkte für Andrang 1 bis 4, Zwischenwerte (z. B. 2.5 aus Label + DJ) linear */
const levelPts = (c: number) => {
  const x = Math.max(1, Math.min(4, c)) - 1;
  const i = Math.floor(x);
  return i >= 3 ? PTS[3] : PTS[i] + (PTS[i + 1] - PTS[i]) * (x - i);
};

/** Punkte aus dem Ticketverkauf: je knapper, desto voller */
const TICKET_PTS = { on_sale: 0, door_only: 0, selling_fast: 5, few_left: 10, sold_out: 15 } as const;

/** Ticket- oder Marketing-Signal, das einen vollen Abend anzeigt */
export const hasSignal = (e: EventCard) =>
  e.ticketStatus === "sold_out" || e.ticketStatus === "few_left" || e.ticketStatus === "selling_fast" || (e.buzz ?? 0) >= 3;

/**
 * 0 bis 100. Kuratierter Andrang zählt am meisten. Die Zugkraft (Label und DJ) ersetzt eine fehlende
 * Einschätzung und gibt sonst -5 bis +10 Punkte. Ticketverkauf bis +15, Marketing -3 bis +6,
 * Interesse in der App bis 15 Punkte.
 */
export function hotScore(e: EventCard, extraGoing = 0): number {
  const pull = eventPull(e);
  const crowd = e.crowd ?? pull;
  const base = crowd ? levelPts(crowd) : 30;
  const bonus = e.crowd && pull ? (pull - 2) * 5 : 0;
  const tickets = e.ticketStatus ? TICKET_PTS[e.ticketStatus] : 0;
  const buzz = e.buzz ? (e.buzz - 2) * 3 : 0;
  const interest = Math.min(15, Math.round(Math.sqrt(Math.max(0, e.going + extraGoing + e.saves)) * 1.5));
  return Math.max(0, Math.min(100, Math.round(base + bonus + tickets + buzz + interest)));
}

/** 0 = entspannt, 1 = warm, 2 = hot, 3 = sehr hot, 4 = legendär (nur mit isLegend) */
export function hotLevel(score: number, legend = false): 0 | 1 | 2 | 3 | 4 {
  if (legend) return 4;
  return score >= 80 ? 3 : score >= 60 ? 2 : score >= 40 ? 1 : 0;
}

/** Nur anzeigen, wenn es eine Einschätzung gibt oder genug Leute interessiert sind */
export const hasHot = (e: EventCard, score: number) => e.crowd !== null || eventPull(e) !== null || hasSignal(e) || score >= 40;

/** Altersgruppen beim Onboarding. age = Alter, mit dem gerechnet wird. */
export const AGE_GROUPS = [
  { key: "u18", age: 16, de: "Unter 18", en: "Under 18" },
  { key: "18", age: 19, de: "18–20", en: "18–20" },
  { key: "21", age: 22, de: "21–24", en: "21–24" },
  { key: "25", age: 27, de: "25–29", en: "25–29" },
  { key: "30", age: 32, de: "30–35", en: "30–35" },
  { key: "36", age: 38, de: "Über 35", en: "Over 35" },
] as const;

export type AgeFit = "no" | "good" | "ok" | "younger" | "older" | null;

/**
 * Passt das Publikum zum Alter?
 * no: Einlass erst ab höherem Alter. good: mitten in der typischen Gruppe.
 * ok: knapp daneben. younger/older: Publikum ist deutlich jünger bzw. älter.
 */
export function ageFit(e: EventCard, age: number | null | undefined): AgeFit {
  if (!age) return null;
  if (e.minAge && age < e.minAge) return "no";
  if (e.ageFrom === null && e.ageTo === null) return null;
  const from = e.ageFrom ?? 0;
  const to = e.ageTo ?? 99;
  if (age >= from && age <= to) return "good";
  const dist = age < from ? from - age : age - to;
  if (dist <= 3) return "ok";
  return age < from ? "older" : "younger";
}

/** Wie gut ein Event zu jemandem passt: Alter, Hot-Wert und Musikgeschmack. Für die Sortierung in "Für dich". */
export function matchScore(e: EventCard, age: number | null | undefined, genres: string[]): number {
  const fit = ageFit(e, age);
  const fitPts = { good: 40, ok: 20, younger: -25, older: -25, no: -100 }[fit ?? "ok"] ?? 0;
  const genrePts = genres.length && e.genres.some((g) => genres.includes(g)) ? 15 : 0;
  return hotScore(e) * 0.5 + (fit === null ? 10 : fitPts) + genrePts;
}

export const ageRange = (e: EventCard) =>
  e.ageFrom && e.ageTo ? `${e.ageFrom}–${e.ageTo}` : e.ageFrom ? `${e.ageFrom}+` : e.ageTo ? `≤ ${e.ageTo}` : null;
