import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/supabase/admin";
import {
  extractProductFromUrl,
  type ExtractedProductData,
} from "@/lib/productExtractor";

export interface BulkFetchInputItem {
  direct_url: string;
  wishlink_url: string;
}

export interface BulkFetchResultItem extends ExtractedProductData {
  direct_url: string;
  wishlink_url: string;
  affiliate_url: string;
  image_url: string;
  status: "success" | "partial" | "blocked";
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
      pairs.map(async (pair): Promise<BulkFetchResultItem> => {
        const extracted = await extractProductFromUrl(pair.direct_url);
        const status: "success" | "partial" | "blocked" =
          extracted.title &&
          extracted.image_urls.length > 0 &&
          extracted.discounted_price !== null
            ? "success"
            : extracted.title || extracted.image_urls.length > 0
            ? "partial"
            : "blocked";

        return {
          ...extracted,
          direct_url: pair.direct_url,
          wishlink_url: pair.wishlink_url,
          affiliate_url: pair.wishlink_url,
          image_url: extracted.image_urls[0] || "",
          status,
        };
      })
    );

    const items: BulkFetchResultItem[] = settled.map((res, idx) =>
      res.status === "fulfilled"
        ? res.value
        : {
            direct_url: pairs[idx].direct_url,
            wishlink_url: pairs[idx].wishlink_url,
            affiliate_url: pairs[idx].wishlink_url,
            platform: null,
            title: "",
            caption: "",
            description: "",
            category: "Shirts",
            sub_category: "",
            gender: "Unisex",
            color_tag: "",
            fit_type: "Regular",
            occasion: "Casual",
            fabric: "100% Cotton",
            care_instructions: "",
            shipping_note: "",
            highlights: [],
            original_price: null,
            discounted_price: null,
            image_urls: [],
            image_url: "",
            blocked: true,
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
