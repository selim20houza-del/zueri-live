import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";
import BottomNav from "@/components/BottomNav";
import { Providers } from "@/components/Providers";
import { getLang } from "@/lib/lang";
import { currentUser, isAdmin } from "@/lib/supabase/server";
import "./globals.css";

// Schriften werden beim Build heruntergeladen und vom eigenen Server ausgeliefert (keine Anfragen an Google)
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Place to be",
  description: "Partys, Community Activities, Neueröffnungen und Konzerte in Zürich – alles an einem Ort.",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Place to be", statusBarStyle: "black" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#000000", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const [user, admin] = await Promise.all([currentUser(), isAdmin()]);
  return (
    <html lang={lang} className={`${archivo.variable} ${inter.variable}`}>
      <body>
        <Providers lang={lang} userId={user?.id ?? null} isAdmin={admin}>
          {children}
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
