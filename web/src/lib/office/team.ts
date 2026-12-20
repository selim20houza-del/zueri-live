/**
 * Das digitale Büro von Place to be: KI-Mitarbeiterinnen mit festen Aufgaben.
 * Jede macht automatisch Runden (siehe rounds.ts) und meldet, was zu tun ist.
 * Die Namen sind erfunden, keine echten Personen.
 */
export type MemberId = "tatjana" | "natascha" | "valentina" | "jasmina" | "svetlana" | "mila" | "zora";

export type Member = {
  id: MemberId;
  name: string;
  role: string;
  color: string;
  /** Kurz: was sie bei jeder Runde macht */
  job: string;
};

export const TEAM: Member[] = [
  {
    id: "tatjana",
    name: "Tatjana",
    role: "Empfang",
    color: "#ff2e93",
    job: "Nimmt neue Einreichungen von Veranstaltern entgegen, prüft sie vor (Datum, Ort, Doppelte, fehlende Angaben) und meldet, was schon zu lange wartet.",
  },
  {
    id: "natascha",
    name: "Natascha",
    role: "Qualität & Redaktion",
    color: "#22d3ff",
    job: "Geht alle Events der nächsten zwei Wochen durch: fehlende Line-ups, Flyer, Tickets, englische Titel, falsche Zeiten und Events in den nächsten 24 Stunden, die der Tages-Check noch nicht geprüft hat.",
  },
  {
    id: "valentina",
    name: "Valentina",
    role: "Verkauf & Partner",
    color: "#ff8a1f",
    job: "Sucht Veranstalter, die viele Events haben, aber noch kein Konto: die besten Kandidaten, um sie als Partner anzusprechen.",
  },
  {
    id: "jasmina",
    name: "Jasmina",
    role: "Community & Abos",
    color: "#a66bff",
    job: "Zählt Nutzer, Benachrichtigungs-Abos, Folgen, Merken und Zusagen und zeigt, welche Events und Labels gerade ziehen.",
  },
  {
    id: "svetlana",
    name: "Svetlana",
    role: "Technik & Support",
    color: "#2ee6a6",
    job: "Prüft, ob die Such-Agenten laufen, ob jede Kategorie genug Events hat und ob Push-Benachrichtigungen eingerichtet sind.",
  },
  {
    id: "mila",
    name: "Mila",
    role: "Marketing & Social Media",
    color: "#d4ff3a",
    job: "Plant die Posts für Instagram und TikTok: stellt jede Woche die Top 5 fürs Wochenende zusammen, meldet starke Events ohne Flyer (schlecht zu posten), schlägt Labels für gemeinsame Posts vor und schaut, ob diese Woche neue Konten dazukommen.",
  },
  {
    id: "zora",
    name: "Zora",
    role: "Viral & Trends",
    color: "#ff5cf0",
    job: "Sucht Events mit Viral-Potenzial: fast ausverkauft, gratis und trotzdem voll, Kult-Labels, Eröffnungen mit Gratis-Aktionen oder Drops, riesiger Hype, viel Interesse in der App. Schlägt pro Event einen Aufhänger für Reel oder Story vor und zeigt, welche Musikrichtungen gerade angesagt sind.",
  },
];

export const member = (id: string) => TEAM.find((m) => m.id === id);
