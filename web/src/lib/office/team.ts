/**
 * Das digitale Büro von Place to be: KI-Mitarbeiterinnen mit festen Aufgaben.
 * Jede macht automatisch Runden (siehe rounds.ts) und meldet, was zu tun ist.
 * Die Namen sind erfunden, keine echten Personen.
 */
export type MemberId = "tatjana" | "natascha" | "valentina" | "jasmina" | "svetlana";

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
];

export const member = (id: string) => TEAM.find((m) => m.id === id);
