import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/supabase/admin";

export interface BulkFetchItem {
  wishlink_url: string;
  resolved_url: string;
  platform: "myntra" | "meesho" | "other";
  title: string;
  image_url: string;
  discounted_price: number | null;
  original_price: number | null;
  status: "success" | "partial" | "blocked";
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

function extractTitleTag(html: string): string | null {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!m?.[1]) return null;
  return m[1].replace(/\s+/g, " ").trim();
}

function extractJsonLdBlocks(html: string): Record<string, unknown>[] {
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
      // ignore malformed JSON-LD
    }
  }
  return results;
}

function toCleanInt(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) {
    return Math.round(val);
  }
  if (typeof val === "string") {
    const cleaned = val.replace(/[^0-9.]/g, "");
    if (!cleaned) return null;
    const num = Math.round(parseFloat(cleaned));
    return Number.isFinite(num) && num > 0 ? num : null;
  }
  return null;
}

function detectPlatform(url: string): "myntra" | "meesho" | "other" {
  const lower = url.toLowerCase();
  if (lower.includes("myntra.com") || lower.includes("mynt.in")) return "myntra";
  if (lower.includes("meesho.com")) return "meesho";
  return "other";
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function fetchOneWishlink(rawUrl: string): Promise<BulkFetchItem> {
  const base: BulkFetchItem = {
    wishlink_url: rawUrl,
    resolved_url: rawUrl,
    platform: detectPlatform(rawUrl),
    title: "",
    image_url: "",
    discounted_price: null,
    original_price: null,
    status: "blocked",
  };

  try {
    const res = await fetch(rawUrl, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9",
      },
    });

    const finalUrl = res.url || rawUrl;
    base.resolved_url = finalUrl;
    base.platform = detectPlatform(finalUrl);

    if (!res.ok) {
      return base;
    }

    const html = await res.text();
    const jsonLds = extractJsonLdBlocks(html);

    let title = extractMetaContent(html, "og:title") || "";
    let imageUrl = extractMetaContent(html, "og:image") || "";
    let discountedPrice: number | null =
      toCleanInt(extractMetaContent(html, "product:price:amount")) ??
      toCleanInt(extractMetaContent(html, "og:price:amount"));
    let originalPrice: number | null = null;

    for (const block of jsonLds) {
      if (!title && typeof block.name === "string") {
        title = block.name.trim();
      }
      if (!imageUrl && block.image) {
        if (typeof block.image === "string") {
          imageUrl = block.image;
        } else if (Array.isArray(block.image) && typeof block.image[0] === "string") {
          imageUrl = block.image[0];
        } else if (
          typeof block.image === "object" &&
          block.image !== null &&
          typeof (block.image as Record<string, unknown>).url === "string"
        ) {
          imageUrl = (block.image as Record<string, unknown>).url as string;
        }
      }
      const offers = block.offers;
      const offerObj = Array.isArray(offers)
        ? (offers[0] as Record<string, unknown> | undefined)
        : (offers as Record<string, unknown> | undefined);

      if (offerObj && typeof offerObj === "object") {
        if (discountedPrice === null) {
          discountedPrice =
            toCleanInt(offerObj.price) ?? toCleanInt(offerObj.lowPrice);
        }
        if (originalPrice === null) {
          originalPrice = toCleanInt(offerObj.highPrice);
        }
      }
    }

    if (!title) {
      title = extractTitleTag(html) || "";
    }

    base.title = decodeHtmlEntities(title)
      .replace(/\s*\|\s*(Myntra|Meesho).*$/i, "")
      .replace(/^Buy\s+/i, "")
      .trim();
    base.image_url = imageUrl.replace(/&amp;/g, "&").trim();
    base.discounted_price = discountedPrice;
    base.original_price = originalPrice;

    if (base.title && base.image_url) {
      base.status = discountedPrice !== null ? "success" : "partial";
    } else if (base.title || base.image_url) {
      base.status = "partial";
    } else {
      base.status = "blocked";
    }

    return base;
  } catch {
    return base;
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!isAdminEmail(user?.email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as { urls?: unknown };
    const rawList = Array.isArray(body.urls) ? body.urls : [];
    const urls = Array.from(
      new Set(
        rawList
          .filter((u): u is string => typeof u === "string")
          .map((u) => u.trim())
          .filter((u) => /^https?:\/\//i.test(u))
      )
    ).slice(0, 20);

    if (urls.length === 0) {
      return NextResponse.json(
        { error: "Please provide at least one valid URL." },
        { status: 400 }
      );
    }

    const settled = await Promise.allSettled(
      urls.map((url) => fetchOneWishlink(url))
    );

    const items: BulkFetchItem[] = settled.map((res, idx) =>
      res.status === "fulfilled"
        ? res.value
        : {
            wishlink_url: urls[idx],
            resolved_url: urls[idx],
            platform: detectPlatform(urls[idx]),
            title: "",
            image_url: "",
            discounted_price: null,
            original_price: null,
            status: "blocked",
          }
    );

    return NextResponse.json({ ok: true, items });
  } catch {
    return NextResponse.json(
      { error: "Failed to process bulk Wishlink fetch." },
      { status: 500 }
    );
  }
}
