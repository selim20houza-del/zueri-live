import type { NextConfig } from "next";

// Alle Seiten werden pro Anfrage gerendert (Sprache, Login und Datumsangaben hängen vom Besucher ab).
// Sicherheits-Header für alle Seiten (Sicherheits-Check 25. Dez. 2026).
// frame-ancestors/X-Frame-Options: Niemand darf die App in eine fremde Seite einbetten
// (sonst könnte man Admins oder Nutzer dazu bringen, unsichtbar auf Knöpfe zu tippen).
// Flyer kommen von vielen fremden Servern, deshalb gibt es keine Regel für Bilder.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  // Flyer-Hochladen: Bilder bis 3 MB über Server-Aktionen (Standard wäre 1 MB)
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
