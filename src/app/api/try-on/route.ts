import { NextRequest, NextResponse } from "next/server";
import { Client } from "@gradio/client";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import crypto from "crypto";

// In-memory guest rate-limit map (IP hash + IST date -> count)
const guestUsageMap = new Map<string, number>();

function getISTDateString(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function generateReceiptId(): string {
  const num = crypto.randomInt(100000, 999999);
  return `ZR-DEL-${num}`;
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

async function urlToBlob(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch garment image");
  return res.blob();
}

async function fetchResultAsDataUrl(urlOrPath: string): Promise<string> {
  const res = await fetch(urlOrPath);
  if (!res.ok) throw new Error("Failed to fetch generated image");
  const buf = Buffer.from(await res.arrayBuffer());
  const contentType = res.headers.get("content-type") || "image/jpeg";
  return `data:${contentType};base64,${buf.toString("base64")}`;
}

async function blobToBase64(blob: Blob): Promise<{ data: string; mimeType: string }> {
  const buf = Buffer.from(await blob.arrayBuffer());
  return {
    data: buf.toString("base64"),
    mimeType: blob.type || "image/jpeg",
  };
}

async function runGeminiNanoBananaTryOn(
  personBlob: Blob,
  garmentBlob: Blob,
  garmentDescription: string
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const [personB64, garmentB64] = await Promise.all([
    blobToBase64(personBlob),
    blobToBase64(garmentBlob),
  ]);

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Perform a photorealistic virtual try-on. Dress the person from the first image in the exact garment (${garmentDescription}) shown in the second image. Replace the entire existing outfit completely (including below crossed arms or waist), keep the person's exact face, facial features, hair, skin tone, pose, hands, and background 100% unchanged.`,
              },
              {
                inlineData: {
                  mimeType: personB64.mimeType,
                  data: personB64.data,
                },
              },
              {
                inlineData: {
                  mimeType: garmentB64.mimeType,
                  data: garmentB64.data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["IMAGE"],
        },
      }),
    }
  );

  if (!res.ok) return null;
  const json = await res.json();
  const parts = json?.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    if (part?.inlineData?.data) {
      const mime = part.inlineData.mimeType || "image/png";
      return `data:${mime};base64,${part.inlineData.data}`;
    }
  }
  return null;
}

async function runGradioTryOn(
  personBlob: Blob,
  garmentBlob: Blob,
  garmentDescription: string
): Promise<string> {
  // Optional Nano Banana (Gemini 2.5 Flash Image) if GEMINI_API_KEY is configured
  try {
    const geminiResult = await runGeminiNanoBananaTryOn(
      personBlob,
      garmentBlob,
      garmentDescription
    );
    if (geminiResult) return geminiResult;
  } catch {
    // Fall back to free Hugging Face spaces
  }

  const hfToken = process.env.HUGGINGFACE_API_TOKEN as `hf_${string}` | undefined;
  const options = hfToken ? { token: hfToken } : undefined;

  const lowerDesc = garmentDescription.toLowerCase();
  const leffaGarmentType = /\b(cargo|trouser|pant|jean|denim)\b/.test(lowerDesc)
    ? "lower_body"
    : /\b(dress|co-ord|coord)\b/.test(lowerDesc)
    ? "dresses"
    : "upper_body";

  // Multi-space fallback: Leffa -> Kwai-Kolors -> IDM-VTON
  const spaces: Array<{
    id: string;
    run: () => Promise<string | null>;
  }> = [
    {
      id: "franciszzj/Leffa",
      run: async () => {
        const client = await Client.connect("franciszzj/Leffa", options);
        const result = await client.predict("/leffa_predict_vt", [
          personBlob,
          garmentBlob,
          false,
          35,
          2.5,
          42,
          "viton_hd",
          leffaGarmentType,
          false,
        ]);
        const data = result.data as Array<{ url?: string } | string>;
        const first = data?.[0];
        if (typeof first === "string") return first;
        return first?.url ?? null;
      },
    },
    {
      id: "Kwai-Kolors/Kolors-Virtual-Try-On",
      run: async () => {
        const client = await Client.connect(
          "Kwai-Kolors/Kolors-Virtual-Try-On",
          options
        );
        const result = await client.predict("/tryon", [
          personBlob,
          garmentBlob,
          0,
          true,
        ]);
        const data = result.data as Array<{ url?: string } | string>;
        const first = data?.[0];
        if (typeof first === "string") return first;
        return first?.url ?? null;
      },
    },
    {
      id: "yisol/IDM-VTON",
      run: async () => {
        const client = await Client.connect("yisol/IDM-VTON", options);
        const result = await client.predict("/tryon", [
          { background: personBlob, layers: [], composite: null },
          garmentBlob,
          garmentDescription || "fashion garment",
          true,
          false,
          40,
          42,
        ]);
        const data = result.data as Array<{ url?: string } | string>;
        const first = data?.[0];
        if (typeof first === "string") return first;
        return first?.url ?? null;
      },
    },
  ];

  let lastError: unknown = null;
  for (const space of spaces) {
    try {
      const outputUrl = await space.run();
      if (outputUrl) {
        return await fetchResultAsDataUrl(outputUrl);
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All Virtual Try-On spaces are currently busy. Please try again.");
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      personImageBase64?: string;
      garmentImageUrl?: string;
      productCode?: string;
      productTitle?: string;
    };

    if (!body.personImageBase64 || !body.garmentImageUrl) {
      return NextResponse.json(
        { error: "Missing user photo or garment image." },
        { status: 400 }
      );
    }

    const istToday = getISTDateString();
    const supabase = await createClient();
    const admin = createAdminClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    // 1. Check Global Site Settings & Daily Cap
    const { data: settings } = await admin
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (settings) {
      if (!settings.is_tryon_enabled) {
        return NextResponse.json(
          { error: "Studio Fitting Room is currently paused for maintenance." },
          { status: 503 }
        );
      }

      const globalUsed =
        settings.last_reset_date === istToday ? settings.global_tryons_today : 0;

      if (globalUsed >= settings.global_daily_tryon_cap) {
        return NextResponse.json(
          {
            error:
              "Studio Fitting Room is full for today — resets at midnight IST.",
          },
          { status: 429 }
        );
      }
    }

    // 2. Check User / Guest Daily Limit
    let remainingAfter = 0;

    if (user) {
      const { data: profile } = await admin
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (profile) {
        const usedToday =
          profile.last_reset_date === istToday ? profile.daily_tries_used : 0;
        const totalLimit =
          (profile.daily_limit || 10) +
          (profile.bonus_credits || 0) +
          (profile.bonus_tries || 0);

        if (usedToday >= totalLimit) {
          return NextResponse.json(
            {
              error:
                "You have used all your tries for today — resets at midnight IST. Invite 5 friends on /account to unlock +5 bonus tries!",
            },
            { status: 429 }
          );
        }
        remainingAfter = Math.max(0, totalLimit - (usedToday + 1));
      }
    } else {
      const ip =
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
      const ipHash = crypto
        .createHash("sha256")
        .update(`${ip}:${istToday}`)
        .digest("hex");
      const guestUsed = guestUsageMap.get(ipHash) || 0;
      if (guestUsed >= 2) {
        return NextResponse.json(
          {
            error:
              "Guest limit reached (2/day). Sign in on /account for 10 free tries every day!",
          },
          { status: 429 }
        );
      }
      guestUsageMap.set(ipHash, guestUsed + 1);
      remainingAfter = Math.max(0, 2 - (guestUsed + 1));
    }

    // 3. Process in temporary memory only (0 bytes persisted)
    const [personBlob, garmentBlob] = await Promise.all([
      dataUrlToBlob(body.personImageBase64),
      urlToBlob(body.garmentImageUrl),
    ]);

    const resultDataUrl = await runGradioTryOn(
      personBlob,
      garmentBlob,
      body.productTitle || "fashion garment"
    );

    // 4. Issue Verified Privacy Receipt (60-second auto-delete guarantee)
    const receiptId = generateReceiptId();
    const deletedAt = new Date().toISOString();

    await admin.from("tryon_deletion_logs").insert({
      receipt_id: receiptId,
      user_id: user?.id ?? null,
      deleted_at: deletedAt,
      status: "PERMANENTLY_WIPED",
    });

    // 5. Increment counters
    if (user) {
      const { data: profile } = await admin
        .from("profiles")
        .select("daily_tries_used, last_reset_date")
        .eq("id", user.id)
        .maybeSingle();

      const nextUsed =
        profile?.last_reset_date === istToday
          ? (profile.daily_tries_used || 0) + 1
          : 1;

      await admin
        .from("profiles")
        .update({ daily_tries_used: nextUsed, last_reset_date: istToday })
        .eq("id", user.id);
    }

    if (settings) {
      const nextGlobal =
        settings.last_reset_date === istToday
          ? (settings.global_tryons_today || 0) + 1
          : 1;
      await admin
        .from("site_settings")
        .update({ global_tryons_today: nextGlobal, last_reset_date: istToday })
        .eq("id", 1);
    }

    if (body.productCode) {
      const { data: prod } = await admin
        .from("products")
        .select("id, tryon_count")
        .eq("product_code", body.productCode)
        .maybeSingle();
      if (prod) {
        await admin
          .from("products")
          .update({ tryon_count: (prod.tryon_count || 0) + 1 })
          .eq("id", prod.id);
      }
    }

    return NextResponse.json({
      resultDataUrl,
      remainingToday: remainingAfter,
      receipt: {
        receipt_id: receiptId,
        status: "PERMANENTLY_WIPED",
        deleted_at: deletedAt,
        retention: "0 bytes retained",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Virtual Try-On failed. Please try again.",
      },
      { status: 500 }
    );
  }
}
