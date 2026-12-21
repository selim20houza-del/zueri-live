import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { containerStatus, createCarousel, createReel, findByCaption, getMe, IG_USERNAME, isInstagramLogin, permalink, publish, refreshToken } from "./api";
import { AUTO_FORMATS, carouselImages, isDue, type AutoPost } from "./due";

const LEASE_MS = 6 * 60_000; // länger als maxDuration der Route
const POLL_MS = 10_000;
const DAY = 864e5;

type Conn = { username: string; ig_user_id: string; expires_at: string; refreshed_at: string };
export type AutopostResult = { result: string; id?: number; detail?: string };

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 500);

async function setPost(sb: SupabaseClient, id: number, row: Record<string, unknown>) {
  const { error } = await sb.from("marketing_posts").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Schlüssel prüfen und speichern. Nimmt nur das Konto @placetobezh an. */
export async function connectInstagram(sb: SupabaseClient, token: string) {
  const me = await getMe(token);
  if (me.username.toLowerCase() !== IG_USERNAME || !me.userId) {
    throw new Error(`Dieser Schlüssel gehört nicht zu @${IG_USERNAME}. Nichts gespeichert.`);
  }
  const saved = await sb.rpc("instagram_token_set", { p_token: token });
  if (saved.error) throw new Error(saved.error.message);
  const now = Date.now();
  const { error } = await sb.from("instagram_connection").upsert({
    id: true,
    username: me.username,
    ig_user_id: me.userId,
    // Schlüssel aus dem Business-Portfolio laufen nicht ab
    expires_at: isInstagramLogin(token) ? new Date(now + 60 * DAY).toISOString() : "2099-12-31T00:00:00Z",
    refreshed_at: new Date(now).toISOString(),
    last_error: null,
  });
  if (error) throw new Error(error.message);
}

export async function disconnectInstagram(sb: SupabaseClient) {
  const del = await sb.rpc("instagram_token_delete");
  if (del.error) throw new Error(del.error.message);
  const { error } = await sb.from("instagram_connection").delete().eq("id", true);
  if (error) throw new Error(error.message);
}

async function loadToken(sb: SupabaseClient): Promise<{ conn: Conn; token: string } | null> {
  const [{ data: conn, error }, tok] = await Promise.all([
    sb.from("instagram_connection").select("username,ig_user_id,expires_at,refreshed_at").maybeSingle(),
    sb.rpc("instagram_token_get"),
  ]);
  if (error || tok.error) throw new Error((error ?? tok.error)!.message);
  if (!conn || !tok.data || conn.username.toLowerCase() !== IG_USERNAME) return null;
  let token = String(tok.data);
  // Wöchentlich verlängern, damit der Schlüssel nie abläuft
  if (isInstagramLogin(token) && Date.now() - Date.parse(conn.refreshed_at) > 7 * DAY) {
    try {
      const r = await refreshToken(token);
      const saved = await sb.rpc("instagram_token_set", { p_token: r.token });
      if (saved.error) throw new Error(saved.error.message);
      token = r.token;
      await sb.from("instagram_connection").update({
        expires_at: new Date(Date.now() + r.expiresIn * 1000).toISOString(),
        refreshed_at: new Date().toISOString(),
        last_error: null,
      }).eq("id", true);
    } catch (e) {
      await sb.from("instagram_connection").update({ last_error: `Verlängern: ${msg(e)}` }).eq("id", true);
    }
  }
  return { conn: conn as Conn, token };
}

/** Ein Lauf: höchstens ein fälliges, freigegebenes Reel oder Karussell posten. */
export async function runAutopost(sb: SupabaseClient, budgetMs = 270_000): Promise<AutopostResult> {
  const end = Date.now() + budgetMs;
  const auth = await loadToken(sb);
  if (!auth) return { result: "not connected" };
  const { token, conn } = auth;

  const { data, error } = await sb.from("marketing_posts").select("*")
    .eq("freigabe", "ok").eq("status", "fertig").eq("platform", "instagram").in("format", AUTO_FORMATS)
    .order("post_date").order("post_time");
  if (error) throw new Error(error.message);
  const free = (p: AutoPost) => !p.auto_claimed_at || Date.now() - Date.parse(p.auto_claimed_at) > LEASE_MS;
  // Unklare zuerst (Veröffentlichen begonnen, Antwort verloren), auch ausserhalb des Zeitfensters: nur nachschauen
  const posts = ((data ?? []) as AutoPost[]).filter(free);
  const post = posts.find((p) => p.auto_publish_at && p.ig_container_id) ?? posts.find((p) => isDue(p));
  if (!post) return { result: "nothing due" };

  // Sperre holen: klappt nur, wenn kein anderer Lauf schneller war
  const claim = sb.from("marketing_posts").update({ auto_claimed_at: new Date().toISOString() }).eq("id", post.id).eq("freigabe", "ok").eq("status", "fertig");
  const { data: got, error: claimErr } = await (post.auto_claimed_at ? claim.eq("auto_claimed_at", post.auto_claimed_at) : claim.is("auto_claimed_at", null)).select("id");
  if (claimErr) throw new Error(claimErr.message);
  if (!got?.length) return { result: "taken", id: post.id };

  const done = async (mediaId: string, link: string | null, note: string | null) => {
    await setPost(sb, post.id, { status: "gepostet", ig_media_id: mediaId || null, posted_url: link, auto_error: note, auto_claimed_at: null });
    return { result: "posted", id: post.id, detail: link ?? mediaId };
  };
  const caption = post.caption!.trim();

  try {
    let container = post.ig_container_id ?? null;
    if (!container) {
      container = post.format === "karussell"
        ? await createCarousel(token, conn.ig_user_id, { images: carouselImages(post.file_url), caption, ki: !!post.ki_label })
        : await createReel(token, conn.ig_user_id, { videoUrl: post.file_url!, caption, ki: !!post.ki_label });
      await setPost(sb, post.id, { ig_container_id: container });
    }

    // Instagram holt und verarbeitet das Video (meist unter einer Minute)
    let st = await containerStatus(token, container);
    while (st.code === "IN_PROGRESS" && Date.now() + POLL_MS < end) {
      await new Promise((r) => setTimeout(r, POLL_MS));
      st = await containerStatus(token, container);
    }
    if (st.code === "PUBLISHED") {
      const hit = await findByCaption(token, conn.ig_user_id, caption).catch(() => null);
      return await done(hit?.mediaId ?? "", hit?.permalink ?? null, hit ? null : "Ist gepostet, Link bitte von Hand eintragen");
    }
    if (st.code === "IN_PROGRESS") {
      await setPost(sb, post.id, { auto_claimed_at: null });
      return { result: "processing", id: post.id };
    }
    if (st.code !== "FINISHED") {
      await setPost(sb, post.id, { ig_container_id: null, auto_publish_at: null });
      throw new Error(`Instagram konnte den Post nicht verarbeiten (${st.code}${st.detail ? `: ${st.detail}` : ""})`);
    }

    if (post.auto_publish_at) {
      // Abgebrochener Versuch, sicher nicht erschienen: beim nächsten Lauf mit dem aktuellen Inhalt neu beginnen
      await setPost(sb, post.id, { auto_claimed_at: null, auto_publish_at: null, ig_container_id: null });
      return { result: "reset", id: post.id };
    }

    // Letzte Kontrolle direkt vor dem Veröffentlichen: immer noch freigegeben, fällig und unverändert?
    const { data: fresh } = await sb.from("marketing_posts").select("*").eq("id", post.id).maybeSingle();
    const f = fresh as AutoPost | null;
    if (!f || !isDue(f) || f.ig_container_id !== container || f.caption?.trim() !== caption || f.file_url !== post.file_url || f.format !== post.format) {
      await setPost(sb, post.id, { auto_claimed_at: null, auto_publish_at: null, ig_container_id: null });
      return { result: "withdrawn", id: post.id };
    }
    const { data: go, error: goErr } = await sb.from("marketing_posts").update({ auto_publish_at: new Date().toISOString() })
      .eq("id", post.id).eq("freigabe", "ok").eq("status", "fertig").eq("ig_container_id", container).select("id");
    if (goErr) throw new Error(goErr.message);
    if (!go?.length) return { result: "withdrawn", id: post.id };

    const { mediaId, issue } = await publish(token, conn.ig_user_id, container);
    const link = mediaId ? await permalink(token, mediaId).catch(() => null) : null;
    return await done(mediaId, link, issue ? `Hinweis von Instagram: ${issue}` : null);
  } catch (e) {
    const detail = msg(e);
    await setPost(sb, post.id, { auto_error: detail, auto_tries: (post.auto_tries ?? 0) + 1, auto_claimed_at: null }).catch(() => {});
    return { result: "failed", id: post.id, detail };
  }
}
