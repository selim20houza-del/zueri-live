import type { Metadata } from "next";
import LegalPage, { Operator } from "@/components/LegalPage";
import { PrivacyEn } from "@/components/LegalEn";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Datenschutz – Place to be" };

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export default function DatenschutzPage() {
  const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;
  return (
    <LegalPage title="Datenschutzerklärung" en={{ title: "Privacy policy", body: <PrivacyEn /> }}>
      <p>
        Hier erklären wir, welche Personendaten wir in der Web-App «Place to be» bearbeiten, wozu und wie lange. Wir richten
        uns nach dem Schweizer Datenschutzgesetz (DSG) und, soweit es anwendbar ist, nach der europäischen
        Datenschutz-Grundverordnung (DSGVO). Kurz gesagt: Wir sammeln so wenig wie möglich, verkaufen keine Daten und
        setzen keine Werbe- oder Tracking-Tools ein.
      </p>

      <h3>1. Verantwortlich</h3>
      <Operator />
      <p>Für alle Fragen zum Datenschutz und für deine Rechte (siehe Ziffer 9) erreichst du uns unter {mail}.</p>

      <h3>2. Wenn du die App nur anschaust</h3>
      <p>
        Du kannst alle Events ohne Konto ansehen. Dabei verarbeitet unser Hosting-Anbieter technisch nötige Daten wie
        IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser und Gerät (Server-Logs). Diese brauchen wir, damit die App
        funktioniert und sicher bleibt. Sie werden nach kurzer Zeit automatisch gelöscht.
      </p>
      <p>
        Für die Karte lädt dein Browser Kartenkacheln von OpenFreeMap. Dabei sieht OpenFreeMap deine IP-Adresse.
        Schriften laden wir vom eigenen Server, nicht von Google.
      </p>

      <h3>3. Was auf deinem Gerät gespeichert wird</h3>
      <p>Wir verwenden nur technisch nötige Cookies und Speicher im Browser, keine Werbe- oder Analyse-Cookies:</p>
      <ul>
        <li><b>Sprache</b> (Cookie «lang», 1 Jahr)</li>
        <li><b>Login</b> (Cookies von Supabase, solange du angemeldet bist)</li>
        <li><b>Einladungs-Link</b> (Cookie «next», 1 Stunde, damit eine Freundes- oder Crew-Einladung nach dem Login klappt)</li>
        <li><b>Merkliste, Zusagen, Interessen und Alter</b> ohne Konto nur lokal im Browser (localStorage)</li>
        <li><b>Hinweis zum Konto</b> (localStorage: wann du ihn weggeklickt hast, damit er 7 Tage nicht mehr erscheint)</li>
      </ul>
      <p>Du kannst diese Daten jederzeit in deinem Browser löschen.</p>

      <h3>4. Konto</h3>
      <p>
        Für ein Konto brauchst du eine E-Mail-Adresse und ein Passwort (oder du meldest dich per Login-Link an). Bei der
        Registrierung schicken wir dir eine Bestätigungs-Mail. Das Passwort speichern wir nur verschlüsselt (als Hash),
        niemand bei uns kann es lesen. Mit Konto speichern wir: E-Mail, Name, Benutzername, gemerkte Events, «Ich gehe
        hin», wem du folgst und wer dir folgt, deine Interessen (Kategorien, Musikrichtungen) und, falls du es angibst,
        deine Altersgruppe. Die Altersgruppe nutzen wir nur, um dir passende Events vorzuschlagen. Freiwillig kannst du
        deinen Instagram-Namen angeben.
      </p>
      <p>
        Folgen: Eingeloggte Nutzer können dich über Name oder Benutzername finden und sehen auf deiner Profilseite Name,
        Benutzername und wie viele Follower du hast. Bei welchen Events du «Ich gehe hin» gedrückt hast, sehen nur
        Freunde, also Leute, denen du folgst und die dir zurückfolgen. Deine Merkliste und deine E-Mail-Adresse sieht
        niemand ausser uns.
      </p>
      <p>
        News per E-Mail bekommst du nur, wenn du das Häkchen setzt. Du kannst sie jederzeit im Profil wieder abbestellen.
      </p>
      <p>Ein Konto ist ab {LEGAL.minAge} Jahren erlaubt.</p>

      <h3>5. Freunde, Crews und was andere sehen</h3>
      <p>
        Wenn du Freunde über deinen Einladungs-Link hinzufügst oder einer Crew beitrittst, sehen diese Personen deinen
        Anzeigenamen, deinen Instagram-Namen (falls angegeben) und bei welchen Events du «Ich gehe hin» gedrückt oder in
        der Crew abgestimmt hast. Fremde sehen das nicht.
      </p>
      <p>
        <b>Öffentlich sichtbar</b> für alle Besucher der App sind: deine Kommentare (mit Anzeigename und Instagram-Name),
        der Durchschnitt aller Bewertungen eines Events (nicht deine einzelne Bewertung mit deinem Namen) und von uns
        freigegebene Fotos und Videos, die du hochgeladen hast (mit deinem Instagram-Namen als Credit, falls angegeben).
      </p>

      <h3>6. Fotos und Videos von Gästen</h3>
      <p>
        Du kannst Fotos und Videos von Events hochladen. Sie werden erst sichtbar, wenn wir sie geprüft und freigegeben
        haben. Abgelehnte Dateien löschen wir. Auf Bildern können andere Personen erkennbar sein. Darum gilt: Lade nur
        Aufnahmen hoch, mit denen die gezeigten Personen einverstanden sind (siehe Nutzungsbedingungen). Wenn du auf einem
        Bild zu sehen bist und es nicht willst, schreib uns an {mail} mit dem Link zum Event. Wir entfernen das Bild
        schnellstmöglich.
      </p>

      <h3>7. Benachrichtigungen (Push)</h3>
      <p>
        Benachrichtigungen bekommst du nur, wenn du sie selbst einschaltest und dein Browser fragt. Wir speichern dafür
        eine technische Adresse deines Browsers (Push-Abo) und welche Nachrichten du willst: Erinnerung am Morgen eines
        Event-Tags für gemerkte Events und Zusagen, und den Wochen-Tipp am Donnerstag. Die Nachrichten laufen über den
        Push-Dienst deines Browsers (z. B. Apple, Google oder Mozilla). Du kannst sie im Profil oder in den
        Browser-Einstellungen jederzeit ausschalten, dann löschen wir das Push-Abo.
      </p>

      <h3>8. Events einreichen und Veranstalter-Konto</h3>
      <p>
        Wenn du ein Event einreichst, speichern wir deinen Namen und deine E-Mail, um bei Fragen nachzufragen, sowie die
        Angaben zum Event und den Flyer. Nach der Freigabe sind die Event-Angaben öffentlich, dein Name und deine E-Mail
        nicht. Für ein Veranstalter-Konto speichern wir zusätzlich deinen Nachweis (z. B. Instagram oder Webseite) und
        mit welchem Veranstalter dein Konto verknüpft ist.
      </p>
      <p>
        Angaben zu DJs, Künstlern und Veranstaltern (Name, Line-up, öffentliche Profile) stammen aus öffentlichen Quellen.
        Beim Sammeln dieser öffentlichen Infos helfen uns KI-Werkzeuge (Claude von Anthropic). Dabei werden keine Daten
        unserer Nutzerinnen und Nutzer weitergegeben. Wer als Künstler oder Veranstalter nicht erwähnt werden möchte,
        schreibt uns an {mail}.
      </p>

      <h3>9. Deine Rechte</h3>
      <p>
        Du kannst jederzeit Auskunft über deine Daten verlangen, falsche Daten berichtigen lassen, die Löschung deines
        Kontos und deiner Daten verlangen, eine Kopie deiner Daten erhalten und einer Bearbeitung widersprechen. Eine
        Einwilligung (z. B. für Push) kannst du jederzeit widerrufen. Dein Konto löschst du im Profil direkt selbst
        («Konto löschen»). Für alles andere schreib an {mail}. Wir antworten innerhalb von 30 Tagen.
      </p>
      <p>
        Du kannst dich auch bei der Aufsichtsbehörde beschweren: in der Schweiz beim Eidgenössischen Datenschutz- und
        Öffentlichkeitsbeauftragten (<a href="https://www.edoeb.admin.ch" {...ext}>EDÖB</a>), in der EU bei der
        Datenschutzbehörde deines Wohnlandes.
      </p>

      <h3>10. Wie lange wir Daten aufbewahren</h3>
      <ul>
        <li>Konto, Merkliste, Freunde, Kommentare und Bewertungen: bis du dein Konto löschst</li>
        <li>Fotos und Videos: bis du oder wir sie entfernen, abgelehnte werden sofort gelöscht</li>
        <li>Push-Abo: bis du Benachrichtigungen ausschaltest oder der Browser es ungültig macht</li>
        <li>Eingereichte Events mit Kontaktangaben: höchstens 12 Monate nach dem Event</li>
        <li>Schutz vor Missbrauch (Einreichen, Flyer, Push): unkenntlich gemachte IP-Adresse (Hash), höchstens 2 Tage</li>
        <li>Server-Logs: wenige Tage bis Wochen, je nach Anbieter</li>
      </ul>

      <h3>11. Wem wir Daten anvertrauen</h3>
      <p>Wir verkaufen keine Daten. Für den Betrieb setzen wir diese Dienstleister ein, die Daten nur in unserem Auftrag bearbeiten:</p>
      <ul>
        <li><b>Supabase</b> (Datenbank, Login, Dateispeicher, Login-Mails). Die Daten liegen in einem Rechenzentrum in Irland (EU). Supabase Inc. hat ihren Sitz in den USA.</li>
        <li><b>Vercel</b> (Hosting der Web-App und Server-Logs). Vercel Inc. hat ihren Sitz in den USA, Anfragen können auch in den USA bearbeitet werden.</li>
        <li><b>OpenFreeMap</b> (Kartenkacheln, sieht deine IP-Adresse)</li>
        <li><b>Push-Dienste</b> deines Browsers (Apple, Google, Mozilla), nur wenn du Benachrichtigungen einschaltest</li>
      </ul>
      <p>
        Bei Übermittlungen in die USA stützen wir uns auf das Swiss-US bzw. EU-US Data Privacy Framework, soweit der Anbieter
        zertifiziert ist, sonst auf die Standardvertragsklauseln der EU-Kommission, die der EDÖB anerkennt.
      </p>
      <p>
        Wenn du Links zu Tickets, Google Kalender, Instagram oder Routen öffnest, gelten die Datenschutzregeln dieser
        Anbieter.
      </p>

      <h3>12. Rechtsgrundlagen (für Personen in der EU)</h3>
      <p>
        Wir bearbeiten deine Daten, um dir die App und dein Konto bereitzustellen (Art. 6 Abs. 1 lit. b DSGVO), mit
        deiner Einwilligung, z. B. für Push und Uploads (lit. a), und aus berechtigtem Interesse an einem sicheren
        Betrieb und an vollständigen Event-Infos (lit. f).
      </p>

      <h3>13. Sicherheit und Änderungen</h3>
      <p>
        Die Verbindung zur App ist verschlüsselt (HTTPS). Zugriffe auf die Datenbank sind mit Rechten geschützt, sodass
        jede Person nur ihre eigenen privaten Daten sieht. Wir passen diese Erklärung an, wenn sich die App ändert. Es gilt
        die hier veröffentlichte Fassung.
      </p>
    </LegalPage>
  );
}
