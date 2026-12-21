// Welcher Post ist jetzt dran? Reine Rechnung ohne Datenbank.

/** So lange nach der geplanten Zeit darf noch automatisch gepostet werden. Älteres bleibt liegen («überfällig»). */
export const WINDOW_MIN = 180;
export const MAX_TRIES = 3;

export type AutoPost = {
  id: number;
  post_date: string;
  post_time: string | null;
  platform: string;
  format: string;
  caption: string | null;
  file_url: string | null;
  status: string;
  freigabe?: string | null;
  ki_label?: boolean | null;
  ig_container_id?: string | null;
  auto_claimed_at?: string | null;
  auto_publish_at?: string | null;
  auto_tries?: number | null;
  auto_error?: string | null;
};

/** Zürcher Uhrzeit als «YYYY-MM-DDTHH:MM» */
export function zurichNow(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(now).map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Formate, die von selbst rausgehen */
export const AUTO_FORMATS = ["reel", "karussell"];

/**
 * Bilder eines Karussells aus einem Link mit Nummern-Bereich:
 * «https://…/silvester/{01-10}.jpg» = 01.jpg bis 10.jpg. Instagram nimmt 2 bis 10 JPEG-Bilder.
 */
export function carouselImages(fileUrl: string | null): string[] {
  const m = fileUrl?.match(/^(https:\/\/\S*)\{(\d{1,2})-(\d{1,2})\}(\S*\.jpe?g)$/i);
  if (!m) return [];
  const [from, to] = [Number(m[2]), Number(m[3])];
  const count = to - from + 1;
  if (count < 2 || count > 10) return [];
  return Array.from({ length: count }, (_, i) => `${m[1]}${String(from + i).padStart(m[2].length, "0")}${m[4]}`);
}

/** Was fehlt, damit dieser Post von selbst rausgeht? null = alles da. */
export function missing(p: AutoPost): string | null {
  if (p.platform !== "instagram" || !AUTO_FORMATS.includes(p.format)) return "nur Reels und Karussells auf Instagram gehen automatisch";
  if (p.format === "karussell") {
    if (!carouselImages(p.file_url).length) return "Bilder-Link fehlt (z. B. https://…/{01-10}.jpg)";
  } else if (!p.file_url || !/^https:\/\/\S+\.(mp4|mov)(\?\S*)?$/i.test(p.file_url)) return "Video-Link fehlt";
  if (!p.caption?.trim()) return "Bildtext fehlt";
  if (!p.post_time) return "Uhrzeit fehlt";
  return null;
}

/** Freigegeben, vollständig und noch nicht zu oft gescheitert (unabhängig von der Uhrzeit) */
export function isReady(p: AutoPost) {
  return p.freigabe === "ok" && p.status === "fertig" && (p.auto_tries ?? 0) < MAX_TRIES && missing(p) === null;
}

/** Geplante Zeit erreicht und noch im Zeitfenster */
export function isDue(p: AutoPost, now = new Date()) {
  if (!isReady(p)) return false;
  const late = (Date.parse(`${zurichNow(now)}Z`) - Date.parse(`${p.post_date}T${p.post_time!.slice(0, 5)}Z`)) / 60000;
  return late >= 0 && late <= WINDOW_MIN;
}
