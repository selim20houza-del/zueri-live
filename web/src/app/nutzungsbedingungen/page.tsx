import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { TermsEn } from "@/components/LegalEn";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Nutzungsbedingungen – Place to be" };

export default function NutzungsbedingungenPage() {
  const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;
  return (
    <LegalPage title="Nutzungsbedingungen" en={{ title: "Terms of use", body: <TermsEn /> }}>
      <p>
        Diese Bedingungen gelten für die Web-App «Place to be» von {LEGAL.operator} («wir»). Wer ein Konto erstellt, Inhalte
        hochlädt oder ein Event einreicht, akzeptiert sie. Wie wir mit Daten umgehen, steht in der{" "}
        <Link href="/datenschutz">Datenschutzerklärung</Link>.
      </p>

      <h3>1. Was Place to be ist</h3>
      <p>
        Place to be zeigt öffentliche Events in der Stadt Zürich. Die App ist kostenlos. Wir sind nicht Veranstalter der
        Events und verkaufen keine Tickets. Tickets kaufst du direkt beim Veranstalter oder dessen Ticket-Anbieter, zu
        deren Bedingungen.
      </p>
      <p>
        Wir geben uns Mühe, dass alle Angaben stimmen, übernehmen aber keine Gewähr. Events können sich ändern oder
        ausfallen. Prüf wichtige Angaben (Zeit, Preis, Alter, Einlass) beim Veranstalter. Hot-Ranking, Andrang und
        Altersangaben sind unsere Einschätzung.
      </p>

      <h3>2. Konto</h3>
      <p>
        Ein Konto ist ab {LEGAL.minAge} Jahren erlaubt. Pro Person ein Konto, keine falschen Angaben, und du bist für alles
        verantwortlich, was über dein Konto passiert. Ob du an einem Event eingelassen wirst, entscheidet der Veranstalter
        (z. B. Mindestalter 18).
      </p>

      <h3>3. Regeln für Kommentare, Bewertungen, Namen und Instagram</h3>
      <p>Bleib fair. Nicht erlaubt sind insbesondere:</p>
      <ul>
        <li>Beleidigungen, Drohungen, Belästigung, Hassrede, Diskriminierung</li>
        <li>falsche Tatsachenbehauptungen über Personen, Clubs oder Veranstalter</li>
        <li>Personendaten anderer (z. B. Telefonnummern, Adressen, Fotos ohne Einverständnis)</li>
        <li>Werbung, Spam, Kettenbriefe oder gekaufte bzw. gefälschte Bewertungen</li>
        <li>Inhalte zu Drogen, Gewalt oder anderen strafbaren Handlungen</li>
        <li>Pornografische oder sexuell anzügliche Inhalte</li>
      </ul>
      <p>
        Bewerte nur Events, an denen du warst. Gib als Instagram-Namen nur deinen eigenen an und gib dich nicht als jemand
        anderes aus.
      </p>

      <h3>4. Fotos und Videos von Gästen</h3>
      <p>Wenn du Fotos oder Videos hochlädst, bestätigst du:</p>
      <ul>
        <li>Du hast sie selbst aufgenommen oder darfst sie verwenden.</li>
        <li>
          Erkennbare Personen sind einverstanden, dass sie in der App gezeigt werden. Keine Aufnahmen von Personen unter
          16 Jahren, keine Nacktheit, nichts, was jemanden blossstellt.
        </li>
        <li>Die Hausregeln des Clubs oder Veranstalters erlauben Aufnahmen (manche Clubs verbieten Fotos).</li>
      </ul>
      <p>
        Du behältst die Rechte an deinen Aufnahmen. Du erlaubst uns aber kostenlos, sie in der App und auf den
        Social-Media-Kanälen von Place to be zu zeigen, mit deinem Instagram-Namen als Credit, falls angegeben. Diese
        Erlaubnis endet, wenn die Aufnahme gelöscht wird. Alles wird vor der Veröffentlichung geprüft. Es gibt keinen
        Anspruch auf Veröffentlichung.
      </p>

      <h3>5. Für Veranstalter</h3>
      <p>
        Wer ein Event einreicht oder ein Veranstalter-Konto nutzt, bestätigt, dass die Angaben stimmen und dass er Flyer,
        Logos und Bilder verwenden darf. Er erlaubt uns, sie kostenlos in der App und für Hinweise auf das Event zu zeigen.
        Ein Veranstalter-Konto gilt nur für den eigenen Club oder die eigene Reihe. Wir prüfen jede Einreichung und
        entscheiden frei, was veröffentlicht wird. Ein Veranstalter-Konto können wir jederzeit entziehen.
      </p>
      <p>
        Flyer, die wir selbst von öffentlichen Seiten der Veranstalter übernehmen, zeigen wir mit Quelle, um auf das Event
        hinzuweisen. Wer Rechte an einem gezeigten Bild hat und es nicht in der App will, meldet das über{" "}
        <Link href="/melden?typ=flyer">Melden</Link>. Wir entfernen es dann.
      </p>

      <h3>6. Was wir tun dürfen</h3>
      <p>
        Wir dürfen Inhalte, die gegen diese Regeln oder gegen das Gesetz verstossen, ohne Vorwarnung entfernen und Konten
        sperren oder löschen. Wenn dir ein Inhalt auffällt, der nicht in Ordnung ist, melde ihn über{" "}
        <Link href="/melden">Melden</Link> (unter jedem Event, Kommentar und Gäste-Foto) oder an {mail}.
      </p>
      <p>
        Wir prüfen Meldungen so schnell wie möglich, in der Regel innert 48 Stunden. Gäste-Fotos und -Videos, auf denen
        sich jemand erkennt und das nicht will, nehmen wir sofort offline. Flyer und Bilder entfernen wir, sobald die
        Rechteinhaberin oder der Rechteinhaber es verlangt.
      </p>

      <h3>7. Haftung</h3>
      <p>
        Wir haften nur für Schäden, die wir absichtlich oder grobfahrlässig verursachen, soweit das Gesetz es zulässt.
        Für Events, Tickets, verlinkte Seiten und Inhalte anderer Nutzerinnen und Nutzer haften wir nicht. Die App kann
        zeitweise nicht erreichbar sein, und wir können Funktionen ändern oder einstellen.
      </p>

      <h3>8. Konto löschen und Änderungen</h3>
      <p>
        Du kannst dein Konto jederzeit im Profil selbst löschen («Konto löschen») oder uns dafür an {mail} schreiben. Wir können diese Bedingungen anpassen. Bei
        wichtigen Änderungen informieren wir in der App.
      </p>

      <h3>9. Recht und Gerichtsstand</h3>
      <p>
        Es gilt Schweizer Recht. Gerichtsstand ist Zürich. Zwingende Gerichtsstände für Konsumentinnen und Konsumenten
        bleiben vorbehalten.
      </p>
    </LegalPage>
  );
}
