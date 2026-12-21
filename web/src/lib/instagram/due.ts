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

/** Was fehlt, damit dieser Post von selbst rausgeht? null = alles da. */
export function missing(p: AutoPost): string | null {
  if (p.platform !== "instagram" || p.format !== "reel") return "nur Instagram-Reels gehen automatisch";
  if (!p.file_url || !/^https:\/\/\S+\.(mp4|mov)(\?\S*)?$/i.test(p.file_url)) return "Video-Link fehlt";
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
