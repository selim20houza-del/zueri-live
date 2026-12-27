import type { Metadata } from "next";
import { LEGAL } from "./legal";
import type { Lang } from "./types";

/** Öffentliche Adresse der App, für Google, Vorschaubilder und die Sitemap */
export const SITE_URL = `https://${LEGAL.website}`;

type Share = { title: string; description: string; path: string; lang?: Lang; images?: string[] };

/**
 * Titel, Beschreibung und Vorschau beim Teilen (WhatsApp, Instagram, Google) für eine Seite.
 * Next ersetzt openGraph einer Unterseite ganz, deshalb stehen hier immer alle Angaben.
 */
export function shareMeta({ title, description, path, lang = "de", images = ["/og.jpg"] }: Share): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: "Place to be", type: "website", locale: lang === "de" ? "de_CH" : "en_GB", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
