import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      productCode?: string;
      action?: "affiliate" | "whatsapp";
    };

    const code = body.productCode?.trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Missing productCode" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: prod } = await admin
      .from("products")
      .select("id, buy_clicks, discounted_price")
      .eq("product_code", code)
      .maybeSingle();

    if (prod) {
      await admin
        .from("products")
        .update({ buy_clicks: (prod.buy_clicks || 0) + 1 })
        .eq("id", prod.id);

      if (body.action === "whatsapp") {
        await admin.from("sales_log").insert({
          product_id: prod.id,
          order_type: "resell",
          amount: prod.discounted_price || 0,
          status: "pending",
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
