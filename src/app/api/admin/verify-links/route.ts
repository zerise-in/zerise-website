import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { LinkStatus } from "@/types/product";

const ADMIN_EMAILS = ["shanmaxshaji@gmail.com", "zerise.in@gmail.com"];

async function checkUrlStatus(url: string): Promise<{
  status: LinkStatus;
  httpCode: number | null;
}> {
  const headers = {
    "User-Agent":
      "Mozilla/5.0 (compatible; ZeriseLinkGuard/1.0; +https://zerise.vercel.app)",
  };

  const classify = (code: number): LinkStatus => {
    if (code >= 200 && code <= 399) return "healthy";
    if (code === 404 || code === 410) return "broken";
    return "check_needed";
  };

  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      headers,
      signal: AbortSignal.timeout(6000),
    });

    if (res.status === 405 || res.status === 501) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers,
        signal: AbortSignal.timeout(6000),
      });
    }

    return {
      status: classify(res.status),
      httpCode: res.status,
    };
  } catch {
    return { status: "check_needed", httpCode: null };
  }
}

async function isAuthorized(req: NextRequest): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    const xCron = req.headers.get("x-cron-secret");
    if (
      authHeader === `Bearer ${cronSecret}` ||
      xCron === cronSecret
    ) {
      return true;
    }
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const email = user?.email?.toLowerCase();
    if (email && ADMIN_EMAILS.includes(email)) {
      return true;
    }
  } catch {
    // ignore auth read failure
  }

  return false;
}

export async function POST(req: NextRequest) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();

  const [{ data: products }, { data: sales }] = await Promise.all([
    admin
      .from("products")
      .select("id, affiliate_url")
      .eq("is_active", true)
      .not("affiliate_url", "is", null),
    admin
      .from("live_sales")
      .select("id, wishlink_url")
      .eq("is_active", true),
  ]);

  const counts = { healthy: 0, check_needed: 0, broken: 0, total: 0 };

  if (products?.length) {
    await Promise.all(
      products.map(async (p) => {
        if (!p.affiliate_url) return;
        const { status, httpCode } = await checkUrlStatus(p.affiliate_url);
        counts[status] += 1;
        counts.total += 1;
        await admin
          .from("products")
          .update({
            link_status: status,
            last_check_code: httpCode,
            last_checked_at: now,
          })
          .eq("id", p.id);
      })
    );
  }

  if (sales?.length) {
    await Promise.all(
      sales.map(async (s) => {
        if (!s.wishlink_url) return;
        const { status } = await checkUrlStatus(s.wishlink_url);
        counts[status] += 1;
        counts.total += 1;
        await admin
          .from("live_sales")
          .update({
            link_status: status,
            last_checked_at: now,
          })
          .eq("id", s.id);
      })
    );
  }

  return NextResponse.json({
    ok: true,
    checked_at: now,
    summary: counts,
  });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
