import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      productCode?: string;
      action?: "affiliate" | "whatsapp";
      targetType?: "product" | "live_sale" | "bundle_item";
      targetId?: string;
      sourceContext?: "homepage" | "pdp" | "complete_the_fit" | "sale_strip";
    };

    const admin = createAdminClient();

    if (body.targetType === "live_sale" && body.targetId) {
      const { data: sale } = await admin
        .from("live_sales")
        .select("id, click_count")
        .eq("id", body.targetId)
        .maybeSingle();

      if (sale) {
        await admin
          .from("live_sales")
          .update({ click_count: (sale.click_count || 0) + 1 })
          .eq("id", sale.id);

        await admin.from("click_events").insert({
          target_type: "live_sale",
          target_id: sale.id,
          source_context: body.sourceContext || "sale_strip",
        });
      }

      return NextResponse.json({ ok: true });
    }

    const code = body.productCode?.trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Missing productCode" }, { status: 400 });
    }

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

      await admin.from("click_events").insert({
        target_type: body.targetType || "product",
        target_id: prod.id,
        product_code: code,
        source_context: body.sourceContext || "pdp",
      });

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
