"use client";
import Link from "next/link";
import { useApp } from "./Providers";

/** Links zu Impressum, Datenschutz und Nutzungsbedingungen (für Fusszeilen) */
export default function LegalLinks() {
  const de = useApp().lang === "de";
  return (
    <nav className="foot legalNav" aria-label={de ? "Rechtliches" : "Legal"}>
      <Link href="/impressum">{de ? "Impressum" : "Legal notice"}</Link>
      <Link href="/datenschutz">{de ? "Datenschutz" : "Privacy"}</Link>
      <Link href="/nutzungsbedingungen">{de ? "Nutzungsbedingungen" : "Terms of use"}</Link>
      <Link href="/melden">{de ? "Melden" : "Report"}</Link>
    </nav>
  );
}
