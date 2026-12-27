/**
 * Angaben für Impressum, Datenschutzerklärung und Nutzungsbedingungen.
 *
 * Alles in eckigen Klammern ist ein Platzhalter und muss vor dem Livegang ersetzt werden.
 * Hier stehen nur Angaben, die ohnehin öffentlich im Impressum stehen müssen.
 */
export const LEGAL = {
  /** Wer die App betreibt (Privatperson) */
  operator: "Selim Houza",
  /** Nur bei Firma: Firmenname, sonst leer lassen */
  company: "",
  street: "Wright-Strasse 59",
  city: "8152 Opfikon",
  country: "Schweiz",
  countryEn: "Switzerland",
  email: "hallo@placetobezh.ch",
  /** Adresse der Web-App */
  website: "www.placetobezh.ch",
  /** Nur bei Firma im Handelsregister: UID (CHE-xxx.xxx.xxx), sonst leer lassen */
  uid: "",
  /** Mindestalter für ein Konto */
  minAge: 16,
  /** Stand der Texte */
  updated: "26. Dezember 2026",
  updatedEn: "26 December 2026",
} as const;

export const hasPlaceholders = Object.values(LEGAL).some((v) => typeof v === "string" && v.startsWith("["));
