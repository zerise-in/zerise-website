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

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    let html = "";
    let blocked = false;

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
      if (!res.ok) {
        blocked = true;
      } else {
        html = await res.text();
      }
    } catch {
      blocked = true;
    } finally {
      clearTimeout(timeout);
    }

    if (blocked || !html) {
      return NextResponse.json({
        blocked: true,
        title: "",
        description: "",
        image_urls: [],
        message:
          "Site blocked automated extraction. Paste direct image URLs one per line below.",
      });
    }

    const images = new Set<string>();
    let title = extractMetaContent(html, "og:title") || "";
    let description = extractMetaContent(html, "og:description") || "";
    const ogImage = extractMetaContent(html, "og:image");
    if (ogImage && /^https?:\/\//i.test(ogImage)) images.add(ogImage);

    // Parse JSON-LD product metadata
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
          }
        }
      }
    }

    // Also scan for common Myntra/Meesho CDN product image URLs in HTML
    const cdnRegex =
      /https:\/\/(?:assets\.myntassets\.com|images\.meesho\.com)\/[^\s"'<>\\]+\.(?:jpg|jpeg|png|webp)/gi;
    const cdnMatches = html.match(cdnRegex) || [];
    for (const url of cdnMatches.slice(0, 12)) {
      images.add(url);
    }

    const imageList = Array.from(images).slice(0, 10);

    return NextResponse.json({
      blocked: imageList.length === 0,
      title: title.slice(0, 140),
      description: description.slice(0, 320),
      image_urls: imageList,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process URL" },
      { status: 500 }
    );
  }
}
