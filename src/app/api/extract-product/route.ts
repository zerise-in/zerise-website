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

function toTitleCase(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function parseDetailsFromUrl(targetUrl: string) {
  let platform: "myntra" | "meesho" | null = null;
  const lowerUrl = targetUrl.toLowerCase();
  if (lowerUrl.includes("myntra.com")) platform = "myntra";
  else if (lowerUrl.includes("meesho.com")) platform = "meesho";

  let slugText = "";
  try {
    const u = new URL(targetUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    // Myntra: /category/brand/product-slug/id/buy
    // Meesho: /product-slug/p/id
    const meaningful = parts.filter(
      (p) => !/^\d+$/.test(p) && p !== "buy" && p !== "p" && p.length > 2
    );
    slugText = meaningful[meaningful.length - 1] || meaningful.join(" ");
  } catch {
    slugText = "";
  }

  const cleanWords = slugText.replace(/[-_]+/g, " ").trim();
  const lower = `${lowerUrl} ${cleanWords.toLowerCase()}`;

  // Category detection
  let category = "Shirts";
  if (/\b(oversized[- ]?t[- ]?shirt|oversized[- ]?tee|drop[- ]?shoulder)\b/i.test(lower)) {
    category = "Oversized Tees";
  } else if (/\b(t[- ]?shirt|tee|polo)\b/i.test(lower)) {
    category = "T-Shirts";
  } else if (/\b(kurta|kurti|ethnic)\b/i.test(lower)) {
    category = "Kurtas";
  } else if (/\b(cargo|cargos)\b/i.test(lower)) {
    category = "Cargos";
  } else if (/\b(trouser|pant|chino|jean|denim)\b/i.test(lower)) {
    category = "Trousers";
  } else if (/\b(jacket|blazer|coat|bomber|shacket)\b/i.test(lower)) {
    category = "Jackets";
  } else if (/\b(hoodie|sweatshirt|pullover)\b/i.test(lower)) {
    category = "Hoodies";
  } else if (/\b(co-?ord|coord|set)\b/i.test(lower)) {
    category = "Co-ords";
  } else if (/\b(watch|belt|bag|cap|sunglass|jewel|accessor)\b/i.test(lower)) {
    category = "Accessories";
  } else if (/\b(shirt)\b/i.test(lower)) {
    category = "Shirts";
  }

  // Gender detection
  let gender = "Unisex";
  if (/\b(women|woman|girls|ladies|womens)\b/i.test(lower)) gender = "Women";
  else if (/\b(men|man|boys|mens)\b/i.test(lower)) gender = "Men";

  // Color detection
  const COLORS = [
    "Black",
    "White",
    "Off White",
    "Cream",
    "Beige",
    "Olive",
    "Navy",
    "Blue",
    "Grey",
    "Charcoal",
    "Brown",
    "Green",
    "Maroon",
    "Red",
    "Pink",
    "Yellow",
    "Lavender",
  ];
  let color_tag = "";
  for (const c of COLORS) {
    if (new RegExp(`\\b${c}\\b`, "i").test(lower)) {
      color_tag = c;
      break;
    }
  }

  // Fit detection
  let fit_type = "Regular";
  if (/\boversized\b/i.test(lower)) fit_type = "Oversized";
  else if (/\brelaxed\b/i.test(lower)) fit_type = "Relaxed";
  else if (/\bboxy\b/i.test(lower)) fit_type = "Boxy";
  else if (/\bslim\b/i.test(lower)) fit_type = "Slim";

  // Occasion detection
  let occasion = "Casual";
  if (/\bformal\b/i.test(lower)) occasion = "Formal";
  else if (/\bfestive\b/i.test(lower)) occasion = "Festive";
  else if (/\bparty\b/i.test(lower)) occasion = "Party";
  else if (/\bstreetwear\b/i.test(lower)) occasion = "Streetwear";

  // Fabric detection
  let fabric = "";
  if (/\blinen\b/i.test(lower)) fabric = "Linen Blend";
  else if (/\bcotton\b/i.test(lower)) fabric = "100% Cotton";
  else if (/\bdenim\b/i.test(lower)) fabric = "Cotton Denim";
  else if (/\bsilk\b/i.test(lower)) fabric = "Silk Blend";
  else if (/\bwool\b/i.test(lower)) fabric = "Wool Blend";

  const shipping_note =
    platform === "myntra"
      ? "Fulfilled via Myntra. Standard Myntra delivery & easy 14-day return policy."
      : platform === "meesho"
      ? "Fulfilled via Meesho. Free delivery & 7-day easy return policy."
      : "";

  return {
    platform,
    title: cleanWords ? toTitleCase(cleanWords) : "",
    category,
    gender,
    color_tag,
    fit_type,
    occasion,
    fabric,
    shipping_note,
  };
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

    const urlMeta = parseDetailsFromUrl(targetUrl);
    const images = new Set<string>();
    let title = "";
    let description = "";
    let originalPrice: number | null = null;
    let discountedPrice: number | null = null;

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
        if (!/Site Maintenance/i.test(html)) {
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
            if (item.offers && typeof item.offers === "object") {
              const offers = item.offers as Record<string, unknown>;
              const p = Number(offers.price);
              if (p > 0) discountedPrice = Math.round(p);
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
      }
    } catch {
      // Proceed to fallback
    } finally {
      clearTimeout(timeout);
    }

    // 2. Fallback via Jina Reader if direct fetch was blocked or found 0 images
    if (images.size === 0) {
      const jinaController = new AbortController();
      const jinaTimeout = setTimeout(() => jinaController.abort(), 9000);
      try {
        const jinaRes = await fetch(`https://r.jina.ai/${targetUrl}`, {
          signal: jinaController.signal,
          headers: { Accept: "text/plain" },
        });
        if (jinaRes.ok) {
          const text = await jinaRes.text();
          if (!/Site Maintenance/i.test(text)) {
            if (!title) {
              const titleMatch = text.match(/^Title:\s*(.+)$/m);
              if (titleMatch?.[1]) title = titleMatch[1].trim();
            }
            collectImageUrls(text, images);
          }
        }
      } catch {
        // Ignore fallback failure
      } finally {
        clearTimeout(jinaTimeout);
      }
    }

    const imageList = Array.from(images).slice(0, 10);
    const finalTitle = (title || urlMeta.title).slice(0, 140);

    return NextResponse.json({
      ...urlMeta,
      blocked: imageList.length === 0,
      title: finalTitle,
      description: description.slice(0, 320),
      original_price: originalPrice,
      discounted_price: discountedPrice,
      image_urls: imageList,
      message:
        imageList.length === 0
          ? "Auto-filled product details from URL! Myntra/Meesho blocked server image scraping — paste direct image URLs (one per line) below."
          : `Auto-filled details & extracted ${imageList.length} image(s).`,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process URL" },
      { status: 500 }
    );
  }
}
