"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { Product } from "@/types/product";
import { TactileButton } from "./TactileButton";
import { GoldDotLoader } from "./Preloader";
import {
  compressImageClientSide,
  downloadLookWithWatermark,
} from "@/lib/imageCompression";
import { createClient } from "@/lib/supabase/client";

interface TryOnStudioProps {
  product: Product;
  whatsappNumber: string;
}

interface PrivacyReceipt {
  receipt_id: string;
  status: string;
  deleted_at: string;
  retention: string;
}

export function TryOnStudio({ product, whatsappNumber }: TryOnStudioProps) {
  const [personPreview, setPersonPreview] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PrivacyReceipt | null>(null);
  const [sliderPos, setSliderPos] = useState(50);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [triesLeft, setTriesLeft] = useState<number>(2);

  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("daily_tries_used, daily_limit, bonus_tries")
            .eq("id", user.id)
            .maybeSingle();
          if (prof) {
            const total = (prof.daily_limit || 10) + (prof.bonus_tries || 0);
            setTriesLeft(Math.max(0, total - (prof.daily_tries_used || 0)));
          }
        } else {
          const todayKey = `zerise_guest_tries_${new Date()
            .toISOString()
            .slice(0, 10)}`;
          const used = parseInt(localStorage.getItem(todayKey) || "0", 10);
          setTriesLeft(Math.max(0, 2 - used));
        }
      } catch {
        // Default to 2
      }
    })();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setResultUrl(null);
    setReceipt(null);
    try {
      const compressed = await compressImageClientSide(file, 768, 1024);
      setPersonPreview(compressed);
    } catch {
      setErrorMsg("Could not process image. Please upload a valid JPEG or PNG.");
    }
  };

  const handleGenerate = async () => {
    if (!personPreview) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const garmentImageUrl = product.image_urls[0];
      const res = await fetch("/api/try-on", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personImageBase64: personPreview,
          garmentImageUrl,
          productCode: product.product_code,
          productTitle: product.title,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Virtual Try-On failed.");
      } else {
        setResultUrl(data.resultDataUrl);
        setReceipt(data.receipt);
        if (typeof data.remainingToday === "number") {
          setTriesLeft(data.remainingToday);
        }
        const todayKey = `zerise_guest_tries_${new Date()
          .toISOString()
          .slice(0, 10)}`;
        const prev = parseInt(localStorage.getItem(todayKey) || "0", 10);
        localStorage.setItem(todayKey, String(prev + 1));
      }
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!resultUrl) return;
    await downloadLookWithWatermark(resultUrl, product.product_code);
  };

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hi ZÉRISE! I tried on ${product.product_code} — ${product.title} (₹${product.discounted_price.toLocaleString("en-IN")}) and would like to order.`
  )}`;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Storefront</span>
        </Link>

        <span className="border border-[#D4AF37] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
          {triesLeft} tries left today
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Product Summary + Upload */}
        <div className="lg:col-span-5 space-y-6">
          <div className="theme-transition flex gap-4 border border-[var(--border)] bg-[var(--surface)] p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image_urls[0]}
              alt={product.title}
              referrerPolicy="no-referrer"
              className="h-28 w-20 shrink-0 object-cover"
            />
            <div className="flex flex-col justify-between">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[#D4AF37]">
                  {product.product_code}
                </span>
                <h1 className="mt-1 text-sm font-medium text-[var(--fg)]">
                  {product.title}
                </h1>
              </div>
              <p className="text-sm font-semibold text-[var(--fg)]">
                ₹{product.discounted_price.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="theme-transition border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--fg)]">
              Upload Your Photo
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
              Stand facing forward in good lighting. Auto-resized client-side and wiped within 60 seconds.
            </p>

            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center border border-dashed border-[var(--border)] bg-[var(--bg)] px-4 py-8 text-center transition-colors hover:border-[#D4AF37]">
              <Upload className="h-5 w-5 text-[#D4AF37]" />
              <span className="mt-2 text-xs font-medium text-[var(--fg)]">
                {personPreview ? "Change Photo" : "Choose a Full / Half-Body Photo"}
              </span>
              <span className="mt-1 text-[11px] text-[var(--muted)]">
                JPEG or PNG • 0 bytes stored
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <TactileButton
              type="button"
              disabled={!personPreview || loading}
              onClick={handleGenerate}
              className="mt-4 flex w-full items-center justify-center gap-2 bg-[var(--fg)] px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>{loading ? "Processing..." : "Wear It Out"}</span>
            </TactileButton>

            {errorMsg && (
              <p className="mt-3 text-xs text-[#D4AF37]">{errorMsg}</p>
            )}
          </div>
        </div>

        {/* Right: Studio Canvas (Loader / Before-After Slider / Privacy Receipt) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="theme-transition flex min-h-[420px] flex-col items-center justify-center border border-[var(--border)] bg-[var(--surface)] p-4">
            {loading ? (
              <GoldDotLoader label="Draping garment in zero-retention memory..." />
            ) : resultUrl && personPreview ? (
              <div className="w-full space-y-4">
                {/* Before / After Comparison Wipe Slider */}
                <div className="relative mx-auto aspect-[3/4] max-h-[540px] w-full max-w-md overflow-hidden border border-[var(--border)] select-none">
                  {/* After (Result) */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resultUrl}
                    alt="Virtual Try-On Result"
                    className="h-full w-full object-cover"
                  />

                  {/* Before (Original Photo Clipped) */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={personPreview}
                      alt="Original Photo"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  {/* Divider Line */}
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#D4AF37]"
                    style={{ left: `${sliderPos}%` }}
                  />

                  {/* Range Control */}
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    aria-label="Before and After comparison slider"
                    className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                  />

                  <span className="pointer-events-none absolute left-3 top-3 bg-[var(--bg)]/85 px-2 py-0.5 text-[10px] uppercase tracking-widest text-[var(--fg)]">
                    Before
                  </span>
                  <span className="pointer-events-none absolute right-3 top-3 bg-[#D4AF37] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#0A0A0A]">
                    After
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3">
                  <TactileButton
                    type="button"
                    onClick={handleDownload}
                    className="flex flex-1 items-center justify-center gap-2 border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)] hover:border-[#D4AF37]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Look</span>
                  </TactileButton>

                  {product.product_type === "affiliate" ? (
                    <a
                      href={product.affiliate_url || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1"
                    >
                      <TactileButton
                        type="button"
                        className="flex w-full items-center justify-center gap-2 bg-[var(--fg)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
                      >
                        <span>Buy It</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </TactileButton>
                    </a>
                  ) : (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1"
                    >
                      <TactileButton
                        type="button"
                        className="flex w-full items-center justify-center gap-2 bg-[var(--fg)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Order on WhatsApp</span>
                      </TactileButton>
                    </a>
                  )}
                </div>
              </div>
            ) : personPreview ? (
              <div className="w-full max-w-sm text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={personPreview}
                  alt="Uploaded preview"
                  className="mx-auto aspect-[3/4] w-full object-cover border border-[var(--border)]"
                />
                <p className="mt-3 text-xs text-[var(--muted)]">
                  Ready. Click <strong className="text-[var(--fg)]">Wear It Out</strong> to generate your look.
                </p>
              </div>
            ) : (
              <div className="text-center">
                <Sparkles className="mx-auto h-6 w-6 text-[#D4AF37]" />
                <p className="mt-3 text-xs uppercase tracking-[0.22em] text-[var(--muted)]">
                  Studio Fitting Room
                </p>
                <p className="mt-1.5 text-xs text-[var(--muted)]">
                  Upload a photo on the left to preview {product.product_code}.
                </p>
              </div>
            )}
          </div>

          {/* Verified Privacy Receipt Card */}
          {receipt && (
            <div className="theme-transition border border-[#D4AF37] bg-[var(--surface)] p-5 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[#D4AF37]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>VERIFIED PRIVACY RECEIPT</span>
                </div>
                <Link
                  href="/privacy"
                  className="text-[11px] uppercase tracking-wider text-[var(--muted)] underline underline-offset-4 hover:text-[var(--fg)]"
                >
                  Verify Log
                </Link>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-1.5 font-mono text-[11px] text-[var(--muted)] sm:grid-cols-2">
                <p>
                  Receipt ID:{" "}
                  <span className="text-[var(--fg)]">{receipt.receipt_id}</span>
                </p>
                <p>
                  Status:{" "}
                  <span className="text-[#D4AF37]">{receipt.status}</span>
                </p>
                <p>
                  Deleted (IST):{" "}
                  <span className="text-[var(--fg)]">
                    {new Date(receipt.deleted_at).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    })}
                  </span>
                </p>
                <p>
                  Retention:{" "}
                  <span className="text-[var(--fg)]">{receipt.retention}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
