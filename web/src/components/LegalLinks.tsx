import Link from "next/link";

/** Links zu Impressum, Datenschutz und Nutzungsbedingungen (für Fusszeilen) */
export default function LegalLinks() {
  return (
    <nav className="foot legalNav" aria-label="Rechtliches">
      <Link href="/impressum">Impressum</Link>
      <Link href="/datenschutz">Datenschutz</Link>
      <Link href="/nutzungsbedingungen">Nutzungsbedingungen</Link>
      <Link href="/melden">Melden</Link>
    </nav>
  );
}
