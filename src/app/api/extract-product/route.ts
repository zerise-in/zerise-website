import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/supabase/admin";
import { extractProductFromUrl } from "@/lib/productExtractor";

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

    const data = await extractProductFromUrl(targetUrl);

    return NextResponse.json({
      ...data,
      message:
        data.image_urls.length === 0
          ? "Auto-filled product details! Myntra/Meesho blocked server image scraping — paste or upload images below."
          : `Auto-filled product details & extracted ${data.image_urls.length} image(s).`,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process URL" },
      { status: 500 }
    );
  }
}
