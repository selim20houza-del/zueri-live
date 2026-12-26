/**
 * Kleinere Version eines Flyers, direkt von derselben Quelle. Manche Anbieter liefern das gleiche Bild in
 * mehreren Grössen; wir speichern nichts bei uns. Unbekannte Quellen: das Original.
 */
export function smallFlyer(src: string): string {
  let u: URL;
  try {
    u = new URL(src);
  } catch {
    return src;
  }
  switch (u.hostname) {
    case "storage.cpstatic.ch":
      // z. B. og_imagex2 (1200 px) → og_image (600 px)
      return src.replace(/(\/storage\/[a-z_]+)x2\//, "$1/");
    case "static.wixstatic.com":
      return /^\/media\/[^/]+$/.test(u.pathname) ? `${src}/v1/fit/w_600,h_600,q_80/flyer.jpg` : src;
    case "images.lumacdn.com":
    case "storage.e.jimdo.com": {
      // Cloudflare: width und height stehen im Pfad, das Seitenverhältnis bleibt gleich
      const w = /width=(\d+)/.exec(src);
      const h = /height=(\d+)/.exec(src);
      if (!w || !h) return src;
      const dpr = Number(/dpr=(\d+)/.exec(src)?.[1] ?? 1);
      const f = 400 / dpr / Math.min(Number(w[1]), Number(h[1]));
      if (f >= 1) return src;
      return src.replace(w[0], `width=${Math.round(Number(w[1]) * f)}`).replace(h[0], `height=${Math.round(Number(h[1]) * f)}`);
    }
    default:
      return src;
  }
}
