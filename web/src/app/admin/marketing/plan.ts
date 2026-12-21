// Werte und Beschriftungen für den Marketing-Plan (gleich wie in Migration 0019).
export const PLATFORMS = ["instagram", "tiktok", "whatsapp", "andere"] as const;
export const FORMATS = ["reel", "karussell", "story", "post"] as const;
export const STATUSES = ["idee", "geplant", "fertig", "gepostet", "ausgelassen"] as const;
export const FREIGABEN = ["offen", "ok", "nein"] as const;

export type Platform = (typeof PLATFORMS)[number];
export type Format = (typeof FORMATS)[number];
export type Status = (typeof STATUSES)[number];
export type Freigabe = (typeof FREIGABEN)[number];

export type Post = {
  id: number;
  post_date: string;
  post_time: string | null;
  platform: Platform;
  format: Format;
  title: string;
  caption: string | null;
  file_name: string | null;
  file_url: string | null;
  status: Status;
  posted_url: string | null;
  note: string | null;
  freigabe?: Freigabe | null;
  freigabe_at?: string | null;
  freigabe_note?: string | null;
  // Automatisch posten (Migration 0027)
  ki_label?: boolean | null;
  ig_container_id?: string | null;
  auto_claimed_at?: string | null;
  auto_publish_at?: string | null;
  auto_tries?: number | null;
  auto_error?: string | null;
};

export const PLATFORM_LABEL: Record<Platform, string> = { instagram: "Instagram", tiktok: "TikTok", whatsapp: "WhatsApp", andere: "Andere" };
export const FORMAT: Record<Format, { label: string; color: string; emoji: string }> = {
  reel: { label: "Reel", color: "#ff2e93", emoji: "🎬" },
  karussell: { label: "Karussell", color: "#22d3ff", emoji: "🖼️" },
  story: { label: "Story", color: "#a66bff", emoji: "⏳" },
  post: { label: "Post", color: "#ff8a1f", emoji: "📌" },
};
export const STATUS: Record<Status, { label: string; color: string }> = {
  idee: { label: "Idee", color: "#9a9bb8" },
  geplant: { label: "Geplant", color: "#ffd23a" },
  fertig: { label: "Fertig, bereit", color: "#22d3ff" },
  gepostet: { label: "Gepostet", color: "#2ee6a6" },
  ausgelassen: { label: "Ausgelassen", color: "#9a9bb8" },
};
export const FREIGABE: Record<Freigabe, { label: string; color: string }> = {
  offen: { label: "Wartet auf dein OK", color: "#ffd23a" },
  ok: { label: "Freigegeben", color: "#2ee6a6" },
  nein: { label: "Abgelehnt", color: "#ff6b6b" },
};
/** Ohne Freigabe-Spalte (Migration 0025 fehlt) gilt ein Post als freigegeben, damit nichts verloren geht. */
export const freigabeOf = (p: Post): Freigabe => p.freigabe ?? "ok";
