/**
 * Angaben für Impressum, Datenschutzerklärung und Nutzungsbedingungen.
 *
 * Alles in eckigen Klammern ist ein Platzhalter und muss vor dem Livegang ersetzt werden.
 * Hier stehen nur Angaben, die ohnehin öffentlich im Impressum stehen müssen.
 */
export const LEGAL = {
  /** Wer die App betreibt (Privatperson, Einzelfirma oder GmbH) */
  operator: "[Vorname Nachname]",
  /** Nur bei Firma: Firmenname, sonst leer lassen */
  company: "",
  street: "[Strasse Nr.]",
  city: "[PLZ Ort]",
  country: "Schweiz",
  email: "hallo@placetobezh.ch",
  /** Adresse der Web-App */
  website: "www.placetobezh.ch",
  /** Nur bei Firma im Handelsregister: UID (CHE-xxx.xxx.xxx), sonst leer lassen */
  uid: "",
  /** Mindestalter für ein Konto */
  minAge: 16,
  /** Stand der Texte */
  updated: "20. Dezember 2026",
} as const;

export const hasPlaceholders = Object.values(LEGAL).some((v) => typeof v === "string" && v.startsWith("["));
