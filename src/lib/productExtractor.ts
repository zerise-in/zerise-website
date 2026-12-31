export interface ExtractedProductData {
  platform: "myntra" | "meesho" | null;
  title: string;
  caption: string;
  description: string;
  category: string;
  sub_category: string;
  gender: string;
  color_tag: string;
  fit_type: string;
  occasion: string;
  fabric: string;
  care_instructions: string;
  shipping_note: string;
  highlights: string[];
  original_price: number | null;
  discounted_price: number | null;
  image_urls: string[];
  blocked: boolean;
}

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
      // Ignore malformed JSON-LD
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
      lower.includes("icon") ||
      lower.includes("badge")
    ) {
      continue;
    }
    out.add(url);
    if (out.size >= 10) break;
  }
}

function toTitleCase(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function toInt(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) {
    return Math.round(val);
  }
  if (typeof val === "string") {
    const cleaned = val.replace(/[^0-9.]/g, "");
    if (!cleaned) return null;
    const n = Math.round(parseFloat(cleaned));
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  return null;
}

function extractPricesFromText(raw: string): {
  discounted: number | null;
  original: number | null;
} {
  let discounted: number | null = null;
  let original: number | null = null;

  // 1. Embedded Myntra/Meesho JSON patterns
  const discMatch = raw.match(
    /"(?:discountedPrice|discounted_price|discounted)"\s*:\s*(\d{2,6})/i
  );
  const mrpMatch = raw.match(/"mrp"\s*:\s*(\d{2,6})/i);
  if (discMatch?.[1]) discounted = parseInt(discMatch[1], 10);
  if (mrpMatch?.[1]) original = parseInt(mrpMatch[1], 10);

  // 2. Fallback to ₹ / Rs. patterns in Jina Reader or HTML
  if (discounted === null || original === null) {
    const matches = Array.from(
      raw.matchAll(/(?:₹|Rs\.?\s*)([0-9][0-9,]{1,6})/gi)
    )
      .map((m) => parseInt(m[1].replace(/,/g, ""), 10))
      .filter((n) => n >= 99 && n <= 200000);

    if (matches.length > 0) {
      const unique = Array.from(new Set(matches.slice(0, 8))).sort(
        (a, b) => a - b
      );
      if (discounted === null) discounted = unique[0];
      if (original === null && unique.length > 1) {
        original = unique[unique.length - 1];
      }
    }
  }

  if (discounted !== null && original !== null && original < discounted) {
    const tmp = discounted;
    discounted = original;
    original = tmp;
  }

  return { discounted, original };
}

function parseDetailsFromTextAndUrl(targetUrl: string, extraText = "") {
  let platform: "myntra" | "meesho" | null = null;
  const lowerUrl = targetUrl.toLowerCase();
  if (lowerUrl.includes("myntra.com") || lowerUrl.includes("mynt.in")) {
    platform = "myntra";
  } else if (lowerUrl.includes("meesho.com")) {
    platform = "meesho";
  }

  let slugText = "";
  let brand = "";
  try {
    const u = new URL(targetUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    const meaningful = parts.filter(
      (p) => !/^\d+$/.test(p) && p !== "buy" && p !== "p" && p.length > 2
    );
    if (meaningful.length >= 2 && platform === "myntra") {
      brand = toTitleCase(meaningful[1].replace(/[-_]+/g, " "));
    }
    slugText = meaningful[meaningful.length - 1] || meaningful.join(" ");
  } catch {
    slugText = "";
  }

  const cleanWords = slugText.replace(/[-_]+/g, " ").trim();
  const combined = `${lowerUrl} ${cleanWords.toLowerCase()} ${extraText.toLowerCase()}`;

  let category = "Shirts";
  let sub_category = "Editorial Essential";
  if (/\b(oversized[- ]?t[- ]?shirt|oversized[- ]?tee|drop[- ]?shoulder)\b/i.test(combined)) {
    category = "Oversized Tees";
    sub_category = "Drop-Shoulder Tee";
  } else if (/\b(t[- ]?shirt|tee|polo)\b/i.test(combined)) {
    category = "T-Shirts";
    sub_category = "Everyday Jersey";
  } else if (/\b(kurti|kurtis)\b/i.test(combined)) {
    category = "Kurtis";
    sub_category = "Contemporary Kurti";
  } else if (/\b(kurta|kurtas)\b/i.test(combined)) {
    category = "Kurtas";
    sub_category = "Contemporary Ethnic";
  } else if (/\b(saree|sarees|sari)\b/i.test(combined)) {
    category = "Sarees";
    sub_category = "Draped Saree";
  } else if (/\b(lehenga|lehengas|ghagra)\b/i.test(combined)) {
    category = "Lehengas";
    sub_category = "Festive Lehenga";
  } else if (/\b(jumpsuit|jumpsuits|romper)\b/i.test(combined)) {
    category = "Jumpsuits";
    sub_category = "Tailored Jumpsuit";
  } else if (/\b(dress|dresses|gown|maxi|midi)\b/i.test(combined)) {
    category = "Dresses";
    sub_category = "Editorial Dress";
  } else if (/\b(skirt|skirts)\b/i.test(combined)) {
    category = "Skirts";
    sub_category = "Pleated & Midi Skirt";
  } else if (/\b(crop[- ]?top|tops|top|blouse|tunic|camisole)\b/i.test(combined)) {
    category = "Tops";
    sub_category = "Statement Top";
  } else if (/\b(cargo|cargos)\b/i.test(combined)) {
    category = "Cargos";
    sub_category = "Utility Cargo";
  } else if (/\b(jeans|denim)\b/i.test(combined)) {
    category = "Jeans";
    sub_category = "Denim";
  } else if (/\b(trackpant|trackpants|jogger|joggers|sweatpant)\b/i.test(combined)) {
    category = "Trackpants";
    sub_category = "Athleisure Trackpant";
  } else if (/\b(shorts)\b/i.test(combined)) {
    category = "Shorts";
    sub_category = "Tailored Shorts";
  } else if (/\b(trouser|pant|chino)\b/i.test(combined)) {
    category = "Trousers";
    sub_category = "Tailored Trousers";
  } else if (/\b(blazer|blazers|suit)\b/i.test(combined)) {
    category = "Blazers";
    sub_category = "Tailored Blazer";
  } else if (/\b(jacket|coat|bomber|shacket)\b/i.test(combined)) {
    category = "Jackets";
    sub_category = "Outerwear";
  } else if (/\b(hoodie|hoodies)\b/i.test(combined)) {
    category = "Hoodies";
    sub_category = "Heavyweight Fleece";
  } else if (/\b(sweatshirt|sweatshirts)\b/i.test(combined)) {
    category = "Sweatshirts";
    sub_category = "Crewneck Fleece";
  } else if (/\b(sweater|sweaters|cardigan|knitwear|pullover)\b/i.test(combined)) {
    category = "Sweaters";
    sub_category = "Knitwear";
  } else if (/\b(co-?ord|coord|set)\b/i.test(combined)) {
    category = "Co-ords";
    sub_category = "Matching Set";
  } else if (/\b(watch|belt|bag|cap|sunglass|jewel|accessor)\b/i.test(combined)) {
    category = "Accessories";
    sub_category = "Studio Accent";
  } else if (/\b(shirt)\b/i.test(combined)) {
    category = "Shirts";
    sub_category = /\blinen\b/i.test(combined) ? "Linen Shirt" : "Casual Shirt";
  }

  let gender = "Unisex";
  if (/\b(kids|boys|girls|toddler|children)\b/i.test(combined)) gender = "Kids";
  else if (/\b(women|woman|ladies|womens)\b/i.test(combined)) gender = "Women";
  else if (/\b(men|man|mens)\b/i.test(combined)) gender = "Men";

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
    if (new RegExp(`\\b${c}\\b`, "i").test(combined)) {
      color_tag = c;
      break;
    }
  }

  let fit_type = "Regular";
  if (/\boversized\b/i.test(combined)) fit_type = "Oversized";
  else if (/\brelaxed\b/i.test(combined)) fit_type = "Relaxed";
  else if (/\bboxy\b/i.test(combined)) fit_type = "Boxy";
  else if (/\bslim\b/i.test(combined)) fit_type = "Slim";

  let occasion = "Casual";
  if (/\bformal\b/i.test(combined)) occasion = "Formal";
  else if (/\bfestive\b/i.test(combined)) occasion = "Festive";
  else if (/\bparty\b/i.test(combined)) occasion = "Party";
  else if (/\bstreetwear\b/i.test(combined)) occasion = "Streetwear";

  let fabric = "100% Cotton";
  let care_instructions = "Machine wash cold on gentle cycle; dry in shade.";
  if (/\blinen\b/i.test(combined)) {
    fabric = "Linen Blend";
    care_instructions = "Gentle cold hand wash; steam or warm iron.";
  } else if (/\bdenim|jean\b/i.test(combined)) {
    fabric = "Cotton Denim";
    care_instructions = "Wash inside out in cold water; do not bleach.";
  } else if (/\bsilk|satin\b/i.test(combined)) {
    fabric = "Silk Blend";
    care_instructions = "Dry clean only; store on padded hanger.";
  } else if (/\bwool|blazer|trench\b/i.test(combined)) {
    fabric = "Wool Blend";
    care_instructions = "Dry clean recommended; steam lightly.";
  } else if (/\bpolyester|viscose|rayon\b/i.test(combined)) {
    fabric = "Poly-Viscose Blend";
    care_instructions = "Cold gentle wash; do not tumble dry.";
  }

  const title = cleanWords ? toTitleCase(cleanWords) : "";
  const caption = [brand, fit_type, color_tag, category]
    .filter(Boolean)
    .join(" • ");
  const description = title
    ? `${title} in ${color_tag || "classic"} ${fabric.toLowerCase()}. Designed with a ${fit_type.toLowerCase()} silhouette for ${occasion.toLowerCase()} styling.`
    : "";

  const highlights = [
    `${fit_type} fit silhouette`,
    `Crafted in ${fabric}`,
    `Ideal for ${occasion} wear`,
    care_instructions,
  ];

  const shipping_note =
    platform === "myntra"
      ? "Fulfilled via Myntra. Standard Myntra delivery & easy 14-day return policy."
      : platform === "meesho"
      ? "Fulfilled via Meesho. Free delivery & 7-day easy return policy."
      : "Standard courier delivery with tracking.";

  return {
    platform,
    title,
    caption,
    description,
    category,
    sub_category,
    gender,
    color_tag,
    fit_type,
    occasion,
    fabric,
    care_instructions,
    shipping_note,
    highlights,
  };
}

export async function extractProductFromUrl(
  targetUrl: string
): Promise<ExtractedProductData> {
  const images = new Set<string>();
  let title = "";
  let description = "";
  let extraText = "";
  let originalPrice: number | null = null;
  let discountedPrice: number | null = null;

  // 1. Direct HTML fetch
  try {
    const res = await fetch(targetUrl, {
      redirect: "follow",
      signal: AbortSignal.timeout(7000),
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
        extraText = html.slice(0, 16000);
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

        discountedPrice =
          toInt(extractMetaContent(html, "product:price:amount")) ??
          toInt(extractMetaContent(html, "og:price:amount"));

        const ldItems = extractJsonLdProducts(html);
        for (const item of ldItems) {
          if (typeof item.name === "string" && !title) title = item.name;
          if (typeof item.description === "string" && !description) {
            description = item.description;
          }
          const offers = Array.isArray(item.offers)
            ? (item.offers[0] as Record<string, unknown> | undefined)
            : (item.offers as Record<string, unknown> | undefined);
          if (offers && typeof offers === "object") {
            if (discountedPrice === null) {
              discountedPrice =
                toInt(offers.price) ?? toInt(offers.lowPrice);
            }
            if (originalPrice === null) {
              originalPrice = toInt(offers.highPrice);
            }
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

        const embeddedPrices = extractPricesFromText(html);
        if (discountedPrice === null) discountedPrice = embeddedPrices.discounted;
        if (originalPrice === null) originalPrice = embeddedPrices.original;

        collectImageUrls(html, images);
      }
    }
  } catch {
    // Proceed to Jina fallback
  }

  // 2. Fallback via Jina Reader if direct fetch was blocked or missed images/prices
  if (images.size === 0 || discountedPrice === null) {
    try {
      const jinaRes = await fetch(`https://r.jina.ai/${targetUrl}`, {
        signal: AbortSignal.timeout(8500),
        headers: { Accept: "text/plain" },
      });
      if (jinaRes.ok) {
        const text = await jinaRes.text();
        if (!/Site Maintenance/i.test(text)) {
          extraText = `${extraText} ${text.slice(0, 8000)}`;
          if (!title) {
            const titleMatch = text.match(/^Title:\s*(.+)$/m);
            if (titleMatch?.[1]) title = titleMatch[1].trim();
          }
          collectImageUrls(text, images);
          const jinaPrices = extractPricesFromText(text);
          if (discountedPrice === null) discountedPrice = jinaPrices.discounted;
          if (originalPrice === null) originalPrice = jinaPrices.original;
        }
      }
    } catch {
      // Ignore fallback failure
    }
  }

  const parsed = parseDetailsFromTextAndUrl(
    targetUrl,
    `${title} ${description} ${extraText}`
  );
  const imageList = Array.from(images).slice(0, 10);

  const cleanTitle = (title || parsed.title)
    .replace(/\s*\|\s*(Myntra|Meesho).*$/i, "")
    .replace(/^Buy\s+/i, "")
    .trim()
    .slice(0, 140);

  return {
    ...parsed,
    title: cleanTitle,
    description: (description || parsed.description).slice(0, 320),
    original_price: originalPrice,
    discounted_price: discountedPrice,
    image_urls: imageList,
    blocked: imageList.length === 0,
  };
}
