import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Startrack",
    short_name: "Startrack",
    description: "Réseau social musical centré sur les albums et checklists d'écoute.",
    start_url: "/",
    display: "standalone",
    background_color: "#222222",
    theme_color: "#FF7BB3",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}