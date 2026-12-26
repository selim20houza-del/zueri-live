import type { Metadata } from "next";
import Link from "next/link";
import Oops from "@/components/Oops";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Nicht gefunden · Place to be" };

export default async function NotFound() {
  const de = (await getLang()) === "de";
  return (
    <Oops
      emoji="🪩"
      title={de ? "Hier läuft gerade nichts" : "Nothing on here"}
      text={de ? "Diese Seite gibt es nicht oder nicht mehr. Vielleicht wurde das Event entfernt." : "This page doesn’t exist, or not any more. The event may have been removed."}
    >
      <Link href="/entdecken?tag=all" className="act pri">{de ? "Alle Events ansehen" : "See all events"}</Link>
      <Link href="/" className="act">{de ? "Zur Startseite" : "Go to the home page"}</Link>
    </Oops>
  );
}
