import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Operator } from "@/components/LegalPage";
import { ImpressumEn } from "@/components/LegalEn";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Impressum – Place to be" };

export default function ImpressumPage() {
  return (
    <LegalPage title="Impressum" en={{ title: "Legal notice", body: <ImpressumEn /> }}>
      <h3>Betreiber der Web-App «Place to be»</h3>
      <Operator />
      <p>Web-App: <a href={`https://${LEGAL.website}`}>{LEGAL.website}</a></p>
      {LEGAL.uid && <p>Unternehmens-Identifikationsnummer (UID): {LEGAL.uid}</p>}

      <h3>Verantwortlich für den Inhalt</h3>
      <p>{LEGAL.operator}, Adresse wie oben.</p>

      <h3>Angaben zu den Events</h3>
      <p>
        Wir sammeln Informationen zu öffentlichen Events in Zürich aus öffentlich zugänglichen Quellen (z. B. Webseiten und
        Social-Media-Profile von Clubs und Veranstaltern) oder erhalten sie direkt von Veranstaltern. Wir prüfen die Angaben
        sorgfältig, können aber nicht garantieren, dass Datum, Zeit, Line-up, Preis, Alter oder andere Angaben stimmen oder
        aktuell sind. Massgebend sind immer die Angaben des Veranstalters. Für die Events selbst ist allein der jeweilige
        Veranstalter verantwortlich.
      </p>
      <p>
        Angaben wie «Hot-Ranking», erwarteter Andrang oder typisches Alter des Publikums sind unsere eigene Einschätzung
        und keine Tatsachenbehauptung.
      </p>

      <h3>Links auf andere Webseiten</h3>
      <p>
        Die App verlinkt auf Webseiten Dritter, etwa für Tickets, Routen oder Instagram. Für deren Inhalte sind allein
        deren Betreiber verantwortlich.
      </p>

      <h3>Urheberrechte</h3>
      <p>
        Texte, Design und Logo von Place to be gehören dem Betreiber. Flyer, Fotos und Logos von Events gehören den
        jeweiligen Veranstaltern oder Fotografen. Wer ein Bild entfernt haben möchte, meldet es über{" "}
        <Link href="/melden?typ=flyer">Melden</Link> oder an <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. Wir
        entfernen es nach der Meldung.
      </p>
      <p>
        Kartendaten: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>-Mitwirkende,
        Kartenkacheln von <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>.
      </p>
    </LegalPage>
  );
}
