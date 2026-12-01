import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Startrack",
    short_name: "Startrack",
    description: "Réseau social musical centré sur les albums et checklists d'écoute.",
    start_url: "/connexion",
    display: "standalone",
    background_color: "#222222",
    theme_color: "#FF7BB3",
    icons: [
      {
        src: "/app-icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/app-icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}