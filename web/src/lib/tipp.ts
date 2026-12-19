// Wochen-Tipp: die heissesten Partys fürs (nächste) Wochenende, nach Hot-Ranking.
import { hotScore } from "./hot";
import { addDays, weekday, zurichDay } from "./time";
import type { EventItem } from "./types";

/**
 * Freitag bis Sonntag (Zürcher Kalendertage) des laufenden Wochenendes bzw. des nächsten.
 * Donnerstag 19. Dez. → Fr 20., Sa 21., So 22.
 */
export function weekendDays(now: Date = new Date()): string[] {
  const today = zurichDay(now);
  const wd = weekday(now.toISOString()); // 0 = So … 6 = Sa
  // Tage bis Freitag; am Wochenende selbst ab heute
  const toFri = wd === 0 ? -2 : wd === 6 ? -1 : 5 - wd;
  const fri = addDays(today, toFri);
  return [fri, addDays(fri, 1), addDays(fri, 2)].filter((d) => d >= today);
}

/** Die n heissesten Partys des Wochenendes (nicht abgesagt, noch nicht vorbei) */
export function weekendTop(events: EventItem[], n = 5, now: Date = new Date()): EventItem[] {
  const days = new Set(weekendDays(now));
  return events
    .filter((e) => e.category === "party" && !e.cancelled && new Date(e.endsAt) > now && days.has(zurichDay(new Date(e.startsAt))))
    .map((e) => ({ e, s: hotScore(e) }))
    .sort((a, b) => b.s - a.s || a.e.startsAt.localeCompare(b.e.startsAt))
    .slice(0, n)
    .map((x) => x.e);
}
