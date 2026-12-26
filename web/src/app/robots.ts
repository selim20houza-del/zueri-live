import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Google darf alles Öffentliche lesen, aber keine Einladungs-Links, Konten oder den Admin-Bereich.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/auth/", "/c/", "/f/", "/crews", "/freunde", "/passwort", "/willkommen"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
