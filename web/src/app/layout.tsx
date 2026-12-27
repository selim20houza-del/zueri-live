import type { Metadata, Viewport } from "next";
import { Archivo, Space_Grotesk } from "next/font/google";
import AccountPopup from "@/components/AccountPopup";
import BottomNav from "@/components/BottomNav";
import { Providers } from "@/components/Providers";
import { getLang } from "@/lib/lang";
import { SITE_URL, shareMeta } from "@/lib/site";
import { hasSupabase } from "@/lib/supabase/env";
import { currentUser, isAdmin } from "@/lib/supabase/server";
import "./globals.css";

// Schriften werden beim Build heruntergeladen und vom eigenen Server ausgeliefert (keine Anfragen an Google)
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
// Glas-Look: Space Grotesk für Text und Titel
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });

// Vorgabe für Seiten ohne eigene Angaben. Adresse (canonical, og:url) setzt jede Seite selbst.
const base = shareMeta({
  title: "Place to be – Partys, Konzerte und Events in Zürich",
  description: "Partys, Konzerte, Community Activities, Pop-ups und Neueröffnungen in Zürich, alles an einem Ort und auf einer Karte.",
  path: "/",
});
export const metadata: Metadata = {
  ...base,
  metadataBase: new URL(SITE_URL),
  alternates: undefined,
  openGraph: { ...base.openGraph, url: undefined },
  // Beispieldaten im Demo-Modus sollen nie bei Google landen
  robots: hasSupabase ? undefined : { index: false },
  manifest: "/manifest.webmanifest",
  icons: { apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Place to be", statusBarStyle: "black" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0d0b1e", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const [user, admin] = await Promise.all([currentUser(), isAdmin()]);
  return (
    <html lang={lang} className={`${archivo.variable} ${grotesk.variable}`}>
      <body>
        <Providers lang={lang} userId={user?.id ?? null} isAdmin={admin}>
          {children}
          <BottomNav />
          <AccountPopup />
        </Providers>
      </body>
    </html>
  );
}
