import Link from "next/link";
import Header from "@/components/Header";
import LegalLinks from "@/components/LegalLinks";
import { getLang } from "@/lib/lang";
import { LEGAL } from "@/lib/legal";

/** Rahmen für Impressum, Datenschutz und Nutzungsbedingungen. Verbindlich ist der deutsche Text (children), Englisch ist eine Übersetzung. */
export default async function LegalPage({ title, en, children }: { title: string; en: { title: string; body: React.ReactNode }; children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <>
      <Header />
      <main className="page dbody legal">
        <h2>{lang === "en" ? en.title : title}</h2>
        {lang === "en" && (
          <p className="note">This is a translation to help you understand. Only the <Link href="#de">German version below</Link> is legally binding.</p>
        )}
        {lang === "en" ? (
          <>
            {en.body}
            <p className="legalUpd">Last updated: {LEGAL.updatedEn}</p>
            <details id="de" className="legalDe">
              <summary className="act">Deutsche Fassung (verbindlich)</summary>
              <div lang="de">{children}</div>
            </details>
          </>
        ) : (
          <>
            {children}
            <p className="legalUpd">Stand: {LEGAL.updated}</p>
          </>
        )}
        <LegalLinks />
      </main>
    </>
  );
}

export function Operator({ en }: { en?: boolean }) {
  return (
    <p>
      {LEGAL.company && <>{LEGAL.company}<br /></>}
      {LEGAL.operator}<br />
      {LEGAL.street}<br />
      {LEGAL.city}<br />
      {en ? LEGAL.countryEn : LEGAL.country}<br />
      {en ? "Email" : "E-Mail"}: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
    </p>
  );
}
