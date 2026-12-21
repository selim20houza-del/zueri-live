/** Wohin nach dem Login? Nur bekannte Ziele, damit niemand auf fremde Seiten umleiten kann. */
export const safeNext = (next: string | undefined | null): string =>
  next && (/^\/(f|c|u)\/[a-z0-9._]{3,20}$/.test(next) || ["/veranstalter", "/willkommen", "/passwort", "/freunde"].includes(next)) ? next : "/";
