import "server-only";

// Offizielle Instagram-Schnittstelle (Instagram API with Instagram Login, Content Publishing).
const BASE = "https://graph.instagram.com";
const V = "v25.0";

/** Nur dieses Konto darf verbunden werden (Schutz vor einem privaten Konto). */
export const IG_USERNAME = "placetobezh";

type Json = Record<string, unknown> & { error?: { message?: string; error_user_msg?: string; code?: number } };

async function call(method: "GET" | "POST", path: string, token: string, params: Record<string, string> = {}): Promise<Json> {
  const url = new URL(`${BASE}/${path}`);
  let body: URLSearchParams | undefined;
  if (method === "GET") {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  } else body = new URLSearchParams(params);
  // Schlüssel im Header, damit er in keiner Adresse oder Fehlermeldung auftaucht
  const res = await fetch(url, { method, body, headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(30_000) });
  const json = (await res.json().catch(() => ({}))) as Json;
  if (!res.ok || json.error) {
    const e = json.error;
    throw new Error(`Instagram: ${e?.error_user_msg || e?.message || `Fehler ${res.status}`}${e?.code ? ` (${e.code})` : ""}`);
  }
  return json;
}

export async function getMe(token: string) {
  const j = await call("GET", `${V}/me`, token, { fields: "user_id,username" });
  return { userId: String(j.user_id ?? ""), username: String(j.username ?? "") };
}

/** Schlüssel um 60 Tage verlängern (muss mindestens 24 Stunden alt sein) */
export async function refreshToken(token: string) {
  const j = await call("GET", "refresh_access_token", token, { grant_type: "ig_refresh_token", access_token: token });
  if (typeof j.access_token !== "string") throw new Error("Instagram: kein neuer Schlüssel");
  return { token: j.access_token, expiresIn: Number(j.expires_in) || 60 * 86400 };
}

export async function createReel(token: string, userId: string, p: { videoUrl: string; caption: string; ki: boolean }) {
  const j = await call("POST", `${V}/${userId}/media`, token, {
    media_type: "REELS",
    video_url: p.videoUrl,
    caption: p.caption,
    share_to_feed: "true",
    ...(p.ki ? { is_ai_generated: "true" } : {}),
  });
  if (!j.id) throw new Error("Instagram: Upload nicht angenommen");
  return String(j.id);
}

export async function containerStatus(token: string, id: string) {
  const j = await call("GET", `${V}/${id}`, token, { fields: "status_code,status" });
  return { code: String(j.status_code ?? ""), detail: String(j.status ?? "") };
}

export async function publish(token: string, userId: string, containerId: string) {
  const j = await call("POST", `${V}/${userId}/media_publish`, token, { creation_id: containerId });
  return { mediaId: String(j.id ?? ""), issue: j.config_issue ? JSON.stringify(j.config_issue) : null };
}

export async function permalink(token: string, mediaId: string) {
  const j = await call("GET", `${V}/${mediaId}`, token, { fields: "permalink" });
  return typeof j.permalink === "string" ? j.permalink : null;
}

/** Bereits veröffentlichten Post am Bildtext wiederfinden (wenn die Antwort verloren ging) */
export async function findByCaption(token: string, userId: string, caption: string) {
  const j = await call("GET", `${V}/${userId}/media`, token, { fields: "id,caption,permalink", limit: "10" });
  const list = (Array.isArray(j.data) ? j.data : []) as { id: string; caption?: string; permalink?: string }[];
  const hit = list.find((m) => (m.caption ?? "").trim() === caption.trim());
  return hit ? { mediaId: hit.id, permalink: hit.permalink ?? null } : null;
}
