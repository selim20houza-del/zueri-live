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
    <LegalPage title="Melden und entfernen">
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
