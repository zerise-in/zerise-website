import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/supabase/admin";

function extractJsonLdProducts(html: string): Record<string, unknown>[] {
  const results: Record<string, unknown>[] = [];
  const regex =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item && typeof item === "object") {
          results.push(item as Record<string, unknown>);
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return results;
}

function extractMetaContent(html: string, prop: string): string | null {
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`,
      "i"
    ),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return m[1].trim();
  }
  return null;
}

function collectImageUrls(rawText: string, out: Set<string>) {
  const normalized = rawText.replace(/\\\//g, "/").replace(/&amp;/g, "&");
  const cdnRegex =
    /https?:\/\/(?:assets\.myntassets\.com|images\.meesho\.com|[^\s"'<>\\)]+)\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>\\)]*)?/gi;
  const matches = normalized.match(cdnRegex) || [];
  for (const url of matches) {
    const lower = url.toLowerCase();
    if (
      lower.includes("favicon") ||
      lower.includes("logo") ||
      lower.includes("sprite") ||
      lower.includes("icon")
    ) {
      continue;
    }
    out.add(url);
    if (out.size >= 12) break;
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !isAdminEmail(user.email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as { url?: string };
    const targetUrl = body.url?.trim();
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      return NextResponse.json(
        { error: "Please provide a valid http(s) product URL." },
        { status: 400 }
      );
    }

    const images = new Set<string>();
    let title = "";
    let description = "";

    // 1. Direct HTML fetch
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
          "Accept-Language": "en-IN,en;q=0.9",
        },
      });
      if (res.ok) {
        const html = await res.text();
        title =
          extractMetaContent(html, "og:title") ||
          extractMetaContent(html, "twitter:title") ||
          "";
        description =
          extractMetaContent(html, "og:description") ||
          extractMetaContent(html, "description") ||
          "";

        const ogImage =
          extractMetaContent(html, "og:image") ||
          extractMetaContent(html, "twitter:image");
        if (ogImage && /^https?:\/\//i.test(ogImage)) images.add(ogImage);

        const ldItems = extractJsonLdProducts(html);
        for (const item of ldItems) {
          if (typeof item.name === "string" && !title) title = item.name;
          if (typeof item.description === "string" && !description) {
            description = item.description;
          }
          if (typeof item.image === "string" && /^https?:\/\//i.test(item.image)) {
            images.add(item.image);
          } else if (Array.isArray(item.image)) {
            for (const img of item.image) {
              if (typeof img === "string" && /^https?:\/\//i.test(img)) {
                images.add(img);
              } else if (
                img &&
                typeof img === "object" &&
                typeof (img as { url?: string }).url === "string"
              ) {
                images.add((img as { url: string }).url);
              }
            }
          }
        }

        collectImageUrls(html, images);
      }
    } catch {
      // Proceed to fallback
    } finally {
      clearTimeout(timeout);
    }

    // 2. Fallback via Jina Reader if direct fetch was blocked or found 0 images
    if (images.size === 0) {
      const jinaController = new AbortController();
      const jinaTimeout = setTimeout(() => jinaController.abort(), 10000);
      try {
        const jinaRes = await fetch(`https://r.jina.ai/${targetUrl}`, {
          signal: jinaController.signal,
          headers: { Accept: "text/plain" },
        });
        if (jinaRes.ok) {
          const text = await jinaRes.text();
          if (!title) {
            const titleMatch = text.match(/^Title:\s*(.+)$/m);
            if (titleMatch?.[1]) title = titleMatch[1].trim();
          }
          collectImageUrls(text, images);
        }
      } catch {
        // Ignore fallback failure
      } finally {
        clearTimeout(jinaTimeout);
      }
    }

    const imageList = Array.from(images).slice(0, 10);

    return NextResponse.json({
      blocked: imageList.length === 0,
      title: title.slice(0, 140),
      description: description.slice(0, 320),
      image_urls: imageList,
      message:
        imageList.length === 0
          ? "Could not auto-extract from this link. Paste direct image URLs one per line below."
          : undefined,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process URL" },
      { status: 500 }
    );
  }
}
