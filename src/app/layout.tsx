import type { Metadata } from "next";
import { Geist, Geist_Mono, Plus_Jakarta_Sans, Poppins } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { GrainOverlay } from "@/components/GrainOverlay";
import { Preloader } from "@/components/Preloader";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { InAppBrowserGuard } from "@/components/InAppBrowserGuard";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
});

const priceFont = Plus_Jakarta_Sans({
  variable: "--font-price",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://zerise.vercel.app"),
  title: {
    default: "Zérise — Editorial Fashion Curation & AI Virtual Try-On",
    template: "%s | Zérise",
  },
  applicationName: "Zérise",
  description:
    "Ultra-minimal, luxury editorial fashion curation, direct reselling, and zero-retention AI Virtual Try-On studio at Zérise.",
  verification: {
    google: "PPEiahX3gfGaKuzsxlFi2nbie5sRmAdCQGsL5BuQhdg",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    url: "https://zerise.vercel.app",
    siteName: "Zérise",
    title: "Zérise — Editorial Fashion Curation & AI Virtual Try-On",
    description:
      "Curated fashion finds, exclusive Zérise drops, and zero-retention AI Virtual Try-On.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Zérise",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Zérise — Editorial Fashion Curation & AI Virtual Try-On",
    description:
      "Curated fashion finds, exclusive Zérise drops, and zero-retention AI Virtual Try-On.",
    images: ["/og-image.png"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://zerise.vercel.app/#website",
      url: "https://zerise.vercel.app/",
      name: "Zérise",
      alternateName: ["zérise", "Zerise"],
    },
    {
      "@type": "Organization",
      "@id": "https://zerise.vercel.app/#organization",
      name: "Zérise",
      url: "https://zerise.vercel.app/",
      logo: {
        "@type": "ImageObject",
        url: "https://zerise.vercel.app/icon-512.png",
        width: 512,
        height: 512,
      },
      sameAs: ["https://instagram.com/zerise.in"],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${poppins.variable} ${priceFont.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ThemeProvider>
          <GrainOverlay />
          <Preloader />
          <InAppBrowserGuard />
          <Header />
          <div className="flex-1 flex flex-col">{children}</div>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
