import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, isAdminEmail } from "@/lib/supabase/admin";
import { DEFAULT_PROMO_BANNERS } from "@/types/product";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return null;
  }
  return user;
}

export async function GET() {
  const user = await requireAdmin();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("promo_banners")
    .select("*")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message, banners: [] }, { status: 200 });
  }

  return NextResponse.json({ banners: data || [] });
}

export async function POST(req: NextRequest) {
  const user = await requireAdmin();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const admin = createAdminClient();

  if (body?.seedDefaults) {
    const rows = DEFAULT_PROMO_BANNERS.map((b) => ({
      title: b.title,
      image_url: b.image_url,
      cta_link: b.cta_link,
      display_order: b.display_order,
      is_active: true,
    }));
    const { data, error } = await admin
      .from("promo_banners")
      .insert(rows)
      .select("*");
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ banners: data || [] });
  }

  const title = String(body?.title || "").trim();
  const image_url = String(body?.image_url || "").trim();
  const cta_link = String(body?.cta_link || "/shop/all").trim() || "/shop/all";
  const display_order = Number(body?.display_order) || 1;
  const is_active = body?.is_active !== false;

  if (!title || !image_url) {
    return NextResponse.json(
      { error: "Title and Banner Image URL are required" },
      { status: 400 }
    );
  }

  const { data, error } = await admin
    .from("promo_banners")
    .insert({ title, image_url, cta_link, display_order, is_active })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ banner: data });
}

export async function PATCH(req: NextRequest) {
  const user = await requireAdmin();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = String(body?.id || "");
  if (!id) {
    return NextResponse.json({ error: "Missing banner id" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.title === "string") updates.title = body.title.trim();
  if (typeof body.cta_link === "string") updates.cta_link = body.cta_link.trim();
  if (typeof body.image_url === "string") updates.image_url = body.image_url.trim();
  if (typeof body.is_active === "boolean") updates.is_active = body.is_active;
  if (typeof body.display_order === "number") updates.display_order = body.display_order;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("promo_banners")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ banner: data });
}

export async function DELETE(req: NextRequest) {
  const user = await requireAdmin();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Missing banner id" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("promo_banners").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
