import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/zr-studio-vault", "/api/"],
      },
    ],
    sitemap: "https://zerise.vercel.app/sitemap.xml",
  };
}
