import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/supabase/admin";

export interface BulkFetchInputItem {
  direct_url: string;
  wishlink_url: string;
}

export interface BulkFetchItem {
  direct_url: string;
  wishlink_url: string;
  affiliate_url: string;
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

async function fetchOnePair(pair: BulkFetchInputItem): Promise<BulkFetchItem> {
  const base: BulkFetchItem = {
    direct_url: pair.direct_url,
    wishlink_url: pair.wishlink_url,
    affiliate_url: pair.wishlink_url,
    platform: detectPlatform(pair.direct_url),
    title: "",
    image_url: "",
    discounted_price: null,
    original_price: null,
    status: "blocked",
  };

  try {
    const res = await fetch(pair.direct_url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9",
      },
    });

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
      base.status = "success";
    } else if (base.title || base.image_url || discountedPrice !== null) {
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

    const body = (await req.json()) as { items?: unknown };
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const pairs: BulkFetchInputItem[] = rawItems
      .filter(
        (x): x is { direct_url: string; wishlink_url: string } =>
          typeof x === "object" &&
          x !== null &&
          typeof (x as Record<string, unknown>).direct_url === "string" &&
          typeof (x as Record<string, unknown>).wishlink_url === "string"
      )
      .map((x) => ({
        direct_url: x.direct_url.trim(),
        wishlink_url: x.wishlink_url.trim(),
      }))
      .filter(
        (x) =>
          /^https?:\/\//i.test(x.direct_url) &&
          /^https?:\/\//i.test(x.wishlink_url)
      )
      .slice(0, 20);

    if (pairs.length === 0) {
      return NextResponse.json(
        { error: "Please provide valid paired direct_url and wishlink_url items." },
        { status: 400 }
      );
    }

    const settled = await Promise.allSettled(
      pairs.map((pair) => fetchOnePair(pair))
    );

    const items: BulkFetchItem[] = settled.map((res, idx) =>
      res.status === "fulfilled"
        ? res.value
        : {
            direct_url: pairs[idx].direct_url,
            wishlink_url: pairs[idx].wishlink_url,
            affiliate_url: pairs[idx].wishlink_url,
            platform: detectPlatform(pairs[idx].direct_url),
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
      { error: "Failed to process paired bulk fetch." },
      { status: 500 }
    );
  }
}
