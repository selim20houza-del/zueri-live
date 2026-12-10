import type { NextConfig } from "next";

// Alle Seiten werden pro Anfrage gerendert (Sprache, Login und Datumsangaben hängen vom Besucher ab).
const nextConfig: NextConfig = {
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
