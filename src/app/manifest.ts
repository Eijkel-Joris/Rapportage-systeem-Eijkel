import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Eijkelboom Veld",
    short_name: "Eijkelboom",
    description: "Uren, hoeveelheden en foto's registreren op het werk – ook zonder bereik.",
    start_url: "/veld",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f9faf7",
    theme_color: "#2f6b2f",
    lang: "nl",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
