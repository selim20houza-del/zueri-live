import type { NextConfig } from "next";

// Alle Seiten werden pro Anfrage gerendert (Sprache, Login und Datumsangaben hängen vom Besucher ab).
const nextConfig: NextConfig = {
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
