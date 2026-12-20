import { LEGAL } from "./legal";

/** Was gemeldet werden kann. Andere Werte werden zu «sonstiges». */
export const REPORT_TYPES = {
  event: "Fehler bei einem Event",
  flyer: "Flyer oder Bild entfernen",
  kommentar: "Kommentar melden",
  medien: "Gäste-Foto oder -Video melden",
  profil: "Künstler- oder Veranstalterprofil",
  sonstiges: "Sonstiges",
} as const;
export type ReportType = keyof typeof REPORT_TYPES;

export const reportType = (v: unknown): ReportType =>
  typeof v === "string" && v in REPORT_TYPES ? (v as ReportType) : "sonstiges";

/** Link auf die Melde-Seite, z. B. reportLink("kommentar", comment.id, `/events/${id}`) */
export function reportLink(typ: ReportType, id?: string | null, path?: string | null) {
  const q = new URLSearchParams({ typ });
  if (id) q.set("id", id);
  if (path && path.startsWith("/")) q.set("seite", path);
  return `/melden?${q}`;
}

/** Vorausgefüllte E-Mail an das Team */
export function reportMailto(typ: ReportType, id?: string, path?: string) {
  const lines = [
    `Art: ${REPORT_TYPES[typ]}`,
    path ? `Seite: https://${LEGAL.website}${path}` : null,
    id ? `Referenz: ${id}` : null,
    "",
    "Was ist das Problem? (z. B. falsche Angabe, ich bin Rechteinhaber des Flyers, ich bin auf dem Foto zu sehen, beleidigender Kommentar)",
    "",
    "",
    "Falls du Rechteinhaber bist: Wer bist du (Club, Veranstalter, Fotograf)?",
    "",
  ].filter((l) => l !== null);
  const subject = `Meldung: ${REPORT_TYPES[typ]}`;
  return `mailto:${LEGAL.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}
