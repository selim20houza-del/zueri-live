import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/Providers";
import { getLang } from "@/lib/lang";
import { currentUser, isAdmin } from "@/lib/supabase/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Place to be",
  description: "Partys, Running Clubs, Neueröffnungen und Konzerte in Zürich – alles an einem Ort.",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Place to be", statusBarStyle: "black" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#000000" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const user = await currentUser();
  const admin = user ? await isAdmin() : false;
  return (
    <html lang={lang}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Providers lang={lang} userId={user?.id ?? null} isAdmin={admin}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
