import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";
import { REPORT_TYPES, reportMailto, reportType } from "@/lib/report";

export const metadata: Metadata = { title: "Melden und entfernen – Place to be", robots: { index: false } };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function MeldenPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const typ = reportType(one(sp.typ));
  const id = one(sp.id)?.slice(0, 80).replace(/[^\w:.-]/g, "");
  const seite = one(sp.seite);
  const path = seite && /^\/[\w\-/]{0,120}$/.test(seite) ? seite : undefined;
  const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;

  return (
    <LegalPage title="Melden und entfernen" en={{ title: "Report and remove", body: (
      <>
        <p>
          Something is wrong, violates your rights or doesn’t belong in the app? Write to us. We check every report as
          quickly as possible, usually within 48 hours, and remove content that breaks the law or our{" "}
          <Link href="/nutzungsbedingungen">terms of use</Link>.
        </p>
        <div className="card reportBox">
          {path && <span className="meta">Page: {path}</span>}
          <a className="act pri" href={reportMailto(typ, id, path)}>Email {LEGAL.email}</a>
          <small className="meta">The email is already filled in (in German). Just add what the problem is, in English or German.</small>
        </div>
        <h3>Flyers, logos and images (for rights holders)</h3>
        <p>
          Flyers and images come from the organisers or from their public websites and are shown with their source. If you
          hold rights to an image and don’t want it in the app, send us the link to the event. We remove the image once we
          have received your report, no discussion. If you’d prefer a different flyer, send it along.
        </p>
        <h3>You appear in a guest photo or video</h3>
        <p>
          Send us the link to the event and a short description of the picture. We take it offline immediately while we
          check the report.
        </p>
        <h3>Comments and profiles</h3>
        <p>
          You can report insulting, false or inappropriate comments right here. Artists and organisers who don’t want to be
          mentioned in the app or want to correct something can also write to {mail}.
        </p>
        <h3>A mistake in an event</h3>
        <p>Wrong date, cancelled, different price? Thanks for telling us, we’ll fix it.</p>
      </>
    ) }}>
      <p>
        Etwas stimmt nicht, verletzt deine Rechte oder gehört nicht in die App? Schreib uns. Wir prüfen jede Meldung so
        schnell wie möglich, in der Regel innert 48 Stunden, und entfernen Inhalte, die gegen das Gesetz oder unsere{" "}
        <Link href="/nutzungsbedingungen">Nutzungsbedingungen</Link> verstossen.
      </p>

      <div className="card reportBox">
        <b>{REPORT_TYPES[typ]}</b>
        {path && <span className="meta">Seite: {path}</span>}
        <a className="act pri" href={reportMailto(typ, id, path)}>E-Mail an {LEGAL.email} schreiben</a>
        <small className="meta">Die E-Mail ist schon vorausgefüllt. Ergänze nur noch, was das Problem ist.</small>
      </div>

      <h3>Flyer, Logos und Bilder (für Rechteinhaber)</h3>
      <p>
        Flyer und Bilder stammen von den Veranstaltern oder von deren öffentlichen Webseiten und werden mit Quelle gezeigt.
        Wenn du Rechte an einem Bild hast (Club, Veranstalter, Grafikerin, Fotograf) und es nicht in der App sehen willst,
        schreib uns mit dem Link zum Event. Wir entfernen das Bild nach deiner Meldung, ohne Diskussion. Wenn du lieber
        einen anderen Flyer willst, schick ihn mit.
      </p>

      <h3>Du bist auf einem Gäste-Foto oder -Video</h3>
      <p>
        Schreib uns mit dem Link zum Event und einer kurzen Beschreibung des Bildes. Wir nehmen es sofort offline,
        während wir die Meldung prüfen.
      </p>

      <h3>Kommentare und Profile</h3>
      <p>
        Beleidigende, falsche oder unpassende Kommentare kannst du direkt hier melden. Künstler und Veranstalter, die
        nicht in der App erwähnt werden wollen oder eine Angabe korrigieren möchten, schreiben uns ebenfalls an {mail}.
      </p>

      <h3>Fehler bei einem Event</h3>
      <p>Falsches Datum, abgesagt, anderer Preis? Danke für den Hinweis, wir korrigieren es.</p>
    </LegalPage>
  );
}
