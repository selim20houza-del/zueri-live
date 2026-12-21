/** «@lena.zh», «instagram.com/lena.zh/» oder «lena.zh» → «lena.zh» (leer = null, ungültig = false) */
export function cleanInstagram(v: unknown): string | null | false {
  let s = String(v ?? "").trim();
  if (!s) return null;
  s = s.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(s) ? s : false;
}
