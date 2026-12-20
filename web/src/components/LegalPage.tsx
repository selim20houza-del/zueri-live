import Header from "@/components/Header";
import LegalLinks from "@/components/LegalLinks";
import { getLang } from "@/lib/lang";
import { LEGAL } from "@/lib/legal";

/** Rahmen für Impressum, Datenschutz und Nutzungsbedingungen */
export default async function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <>
      <Header />
      <div className="page dbody legal">
        <h2>{title}</h2>
        {lang === "en" && (
          <p className="note">Our legal texts are only available in German. The German version applies. If you have a question, write to {LEGAL.email}.</p>
        )}
        {children}
        <p className="legalUpd">Stand: {LEGAL.updated}</p>
        <LegalLinks />
      </div>
    </>
  );
}

export function Operator() {
  return (
    <p>
      {LEGAL.company && <>{LEGAL.company}<br /></>}
      {LEGAL.operator}<br />
      {LEGAL.street}<br />
      {LEGAL.city}<br />
      {LEGAL.country}<br />
      E-Mail: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
    </p>
  );
}
