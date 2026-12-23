import type { Metadata, Viewport } from "next";
import { Archivo, Space_Grotesk } from "next/font/google";
import AccountPopup from "@/components/AccountPopup";
import BottomNav from "@/components/BottomNav";
import { Providers } from "@/components/Providers";
import { getLang } from "@/lib/lang";
import { currentUser, isAdmin } from "@/lib/supabase/server";
import "./globals.css";

// Schriften werden beim Build heruntergeladen und vom eigenen Server ausgeliefert (keine Anfragen an Google)
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
// Glas-Look: Space Grotesk für Text und Titel
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });

export const metadata: Metadata = {
  title: "Place to be",
  description: "Partys, Community Activities, Neueröffnungen und Konzerte in Zürich – alles an einem Ort.",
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
