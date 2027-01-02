"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  MessageCircle,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Product } from "@/types/product";
import { TactileButton } from "./TactileButton";
import { HalftoneTryOnLoader } from "./HalftoneTryOnLoader";
import {
  downloadLookWithWatermark,
  prepareTryOnImage,
  restoreAspectFromTryOnResult,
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
  const [rawOriginalPreview, setRawOriginalPreview] = useState<string | null>(null);
  const [cropBox, setCropBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PrivacyReceipt | null>(null);
  const [sliderPos, setSliderPos] = useState(50);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [triesLeft, setTriesLeft] = useState<number>(2);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [showLimitModal, setShowLimitModal] = useState<boolean>(false);

  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setIsLoggedIn(true);
          const { data: prof } = await supabase
            .from("profiles")
            .select("daily_tries_used, daily_limit, bonus_credits, bonus_tries")
            .eq("id", user.id)
            .maybeSingle();
          if (prof) {
            const total =
              (prof.daily_limit || 10) +
              (prof.bonus_credits || 0) +
              (prof.bonus_tries || 0);
            const left = Math.max(0, total - (prof.daily_tries_used || 0));
            setTriesLeft(left);
            if (left === 0) setShowLimitModal(true);
          }
        } else {
          setIsLoggedIn(false);
          const todayKey = `zerise_guest_tries_${new Date()
            .toISOString()
            .slice(0, 10)}`;
          const used = parseInt(localStorage.getItem(todayKey) || "0", 10);
          const left = Math.max(0, 2 - used);
          setTriesLeft(left);
          if (left === 0) setShowLimitModal(true);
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
      const prepared = await prepareTryOnImage(file, 768, 1024);
      setPersonPreview(prepared.dataUrl);
      setCropBox(prepared.cropBox);
      // Also restore original aspect for crisp before/after preview
      const cleanOrig = await restoreAspectFromTryOnResult(
        prepared.dataUrl,
        prepared.cropBox
      );
      setRawOriginalPreview(cleanOrig);
    } catch {
      setErrorMsg("Could not process image. Please upload a valid JPEG or PNG.");
    }
  };

  const handleGenerate = async () => {
    if (triesLeft <= 0) {
      setShowLimitModal(true);
      return;
    }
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
          productTitle: `${product.title} (${product.category}, ${product.fit_type || "regular"} fit)`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) {
          setTriesLeft(0);
          setShowLimitModal(true);
        }
        setErrorMsg(data.error || "Virtual Try-On failed.");
      } else {
        const restored = cropBox
          ? await restoreAspectFromTryOnResult(data.resultDataUrl, cropBox)
          : data.resultDataUrl;
        setResultUrl(restored);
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

  const beforePreview = rawOriginalPreview || personPreview;

  return (
    <main className="mx-auto w-full max-w-[1280px] px-3 pb-20 pt-5 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          href={`/product/${encodeURIComponent(product.product_code)}`}
          className="flex min-h-[44px] items-center gap-2 text-xs uppercase tracking-[0.18em] text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Product</span>
        </Link>

        <span className="liquid-glass rounded-full px-4 py-2 text-xs font-medium text-[#D4AF37]">
          {triesLeft} tries left today
        </span>
      </div>

      {/* Studio Beta Notice */}
      <div className="liquid-glass-card mb-6 rounded-2xl border-[#D4AF37]/30 px-4 py-3 text-center text-xs text-[var(--muted)]">
        <span className="font-semibold text-[#D4AF37]">Studio Preview:</span>{" "}
        This page is currently under development and will get even sharper and more accurate in future updates.
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Product Summary + Upload */}
        <div className="lg:col-span-5 space-y-5">
          <div className="liquid-glass-card flex gap-4 rounded-3xl p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image_urls[0]}
              alt={product.title}
              referrerPolicy="no-referrer"
              className="h-28 w-22 shrink-0 rounded-2xl object-cover"
            />
            <div className="flex flex-col justify-between py-0.5">
              <div>
                <span className="font-mono text-[11px] font-medium text-[#D4AF37]">
                  {product.product_code}
                </span>
                <h1 className="mt-1 text-base font-light tracking-tight text-[var(--fg)]">
                  {product.title}
                </h1>
              </div>
              <p className="font-price text-sm font-semibold text-[var(--fg)]">
                ₹{product.discounted_price.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="liquid-glass-card rounded-3xl p-6">
            <h2 className="text-lg font-light tracking-tight text-[var(--fg)]">
              Upload Your Photo
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              Follow this quick pose guide for accurate results. Wiped within 60 seconds.
            </p>

            {/* Do's & Don'ts Liquid Glass Guide */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {[
                {
                  src: "/guide-do.jpg",
                  badge: "DO",
                  caption: "Arms Relaxed",
                  isDo: true,
                },
                {
                  src: "/guide-dont-crossed.jpg",
                  badge: "DON'T",
                  caption: "Crossed Arms",
                  isDo: false,
                },
                {
                  src: "/guide-dont-side.jpg",
                  badge: "DON'T",
                  caption: "Side / Covered",
                  isDo: false,
                },
              ].map((g) => (
                <div
                  key={g.caption}
                  className={`overflow-hidden rounded-2xl border backdrop-blur-md transition-transform ${
                    g.isDo
                      ? "border-emerald-500/45 bg-emerald-500/10"
                      : "border-red-500/45 bg-red-500/10"
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={g.src}
                      alt={`${g.badge}: ${g.caption}`}
                      className="h-full w-full object-cover object-top"
                    />
                    <span
                      className={`absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wider text-white backdrop-blur-md ${
                        g.isDo ? "bg-emerald-600/85" : "bg-red-600/85"
                      }`}
                    >
                      {g.badge}
                    </span>
                  </div>
                  <p
                    className={`py-1.5 text-center text-[10px] font-semibold ${
                      g.isDo ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {g.caption}
                  </p>
                </div>
              ))}
            </div>

            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-white/70 px-4 py-7 text-center transition-colors hover:border-[#D4AF37]">
              <Upload className="h-5 w-5 text-[#D4AF37]" />
              <span className="mt-2 text-xs font-medium text-[var(--fg)]">
                {beforePreview ? "Change Photo" : "Choose a Full / Half-Body Photo"}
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
              className="mt-4 flex min-h-[50px] w-full items-center justify-center rounded-full border border-black/10 bg-white px-6 text-sm font-light tracking-wide shadow-sm hover:border-[#D4AF37]"
            >
              <span className="text-gold-flash">
                {loading
                  ? "Processing..."
                  : triesLeft <= 0
                  ? isLoggedIn
                    ? "Refer Friends to Continue"
                    : "Sign In to Continue"
                  : "Wear It Out"}
              </span>
            </TactileButton>

            {triesLeft <= 0 && (
              <div className="mt-3 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3 text-xs text-[var(--fg)]">
                <p className="font-medium">
                  {isLoggedIn
                    ? "Daily tries limit reached. Refer friends to unlock +5 bonus tries!"
                    : "2 free guest tries used. Sign in or refer friends to continue wearing it out."}
                </p>
                <Link
                  href="/account"
                  className="mt-2 inline-flex min-h-[36px] items-center rounded-full bg-[#0A0A0A] px-4 text-[11px] font-semibold uppercase tracking-wider text-white"
                >
                  {isLoggedIn ? "Refer & Earn Tries" : "Sign In / Refer"}
                </Link>
              </div>
            )}

            {errorMsg && (
              <p className="mt-3 text-xs text-[#D4AF37]">{errorMsg}</p>
            )}
          </div>
        </div>

        {/* Limit Reached Popup Modal */}
        {showLimitModal && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <div className="liquid-glass-card w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl">
              <h3 className="text-lg font-medium tracking-tight text-[var(--fg)]">
                {isLoggedIn
                  ? "Daily Tries Limit Reached"
                  : "Free Guest Tries Used"}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                {isLoggedIn
                  ? "You have used all your tries for today. Refer friends on your account page to unlock +5 bonus tries, or come back tomorrow."
                  : "You have used your 2 free guest tries for today. Log in to get 10 free tries daily, or refer friends to continue wearing it out!"}
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <Link
                  href="/account"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#0A0A0A] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-white"
                >
                  {isLoggedIn ? "Refer Friends" : "Sign In to Continue"}
                </Link>
                <button
                  type="button"
                  onClick={() => setShowLimitModal(false)}
                  className="min-h-[40px] w-full rounded-full border border-black/10 px-4 text-xs font-medium text-[var(--muted)] hover:text-[var(--fg)]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Right: Studio Canvas */}
        <div className="lg:col-span-7 space-y-5">
          <div className="liquid-glass-card flex min-h-[420px] flex-col items-center justify-center rounded-3xl p-4 sm:p-6">
            {loading ? (
              <HalftoneTryOnLoader previewUrl={beforePreview} />
            ) : resultUrl && beforePreview ? (
              <div className="w-full space-y-4">
                {/* Before / After Comparison Wipe Slider */}
                <div className="relative mx-auto max-h-[560px] w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] select-none">
                  {/* After (Result) */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resultUrl}
                    alt="Virtual Try-On Result"
                    className="block h-auto w-full object-contain"
                  />

                  {/* Before (Original Photo Clipped) */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={beforePreview}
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

                  <span className="liquid-glass pointer-events-none absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-widest text-[var(--fg)]">
                    Before
                  </span>
                  <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#0A0A0A]">
                    After
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3">
                  <TactileButton
                    type="button"
                    onClick={handleDownload}
                    className="liquid-glass flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg)] hover:border-[#D4AF37]"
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
                        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A]"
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
                        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Order on WhatsApp</span>
                      </TactileButton>
                    </a>
                  )}
                </div>
              </div>
            ) : beforePreview ? (
              <div className="w-full max-w-sm text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={beforePreview}
                  alt="Uploaded preview"
                  className="mx-auto max-h-[440px] w-auto rounded-2xl border border-[var(--border)] object-contain"
                />
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm font-light tracking-tight text-[var(--fg)]">
                  Studio Fitting Room
                </p>
                <p className="mt-1.5 text-xs text-[var(--muted)]">
                  Upload a photo to preview {product.product_code}.
                </p>
              </div>
            )}
          </div>

          {/* Verified Privacy Receipt Card */}
          {receipt && (
            <div className="liquid-glass-card rounded-3xl border-[#D4AF37]/40 p-5 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[#D4AF37]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verified Privacy Receipt</span>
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
