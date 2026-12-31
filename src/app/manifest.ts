import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Zérise",
    short_name: "Zérise",
    description:
      "Ultra-minimal luxury fashion curation and zero-retention AI Virtual Try-On studio.",
    start_url: "/",
    display: "standalone",
    background_color: "#fcfbf8",
    theme_color: "#0a0a0a",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
