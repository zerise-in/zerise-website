"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  MessageCircle,
  Ruler,
} from "lucide-react";
import { Product, categoryToSlug } from "@/types/product";
import { TactileButton } from "./TactileButton";
import { SizeGuideModal } from "./SizeGuideModal";
import { ProductCard } from "./ProductCard";
import { ZeriseLogo } from "./ZeriseLogo";

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  pairedProducts?: Product[];
  whatsappNumber: string;
}

export function ProductDetailView({
  product,
  relatedProducts,
  pairedProducts = [],
  whatsappNumber,
}: ProductDetailViewProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [activeColorIdx, setActiveColorIdx] = useState<number | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>(
    product.sizes?.[0] ?? "Free Size"
  );
  const [copied, setCopied] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<
    "details" | "specs" | "shipping" | null
  >("details");
  const galleryRef = useRef<HTMLDivElement>(null);

  const colorVariants = product.color_variants ?? [];
  const activeVariant =
    activeColorIdx !== null ? colorVariants[activeColorIdx] : null;
  const selectedColorName = activeVariant?.name || product.color_tag || "";

  const images =
    activeVariant && activeVariant.image_urls.length > 0
      ? activeVariant.image_urls
      : product.image_urls?.length > 0
      ? product.image_urls
      : [];
  const displayDiscountedPrice =
    activeVariant?.discounted_price && activeVariant.discounted_price > 0
      ? activeVariant.discounted_price
      : product.discounted_price;
  const displayOriginalPrice =
    activeVariant?.original_price && activeVariant.original_price > 0
      ? activeVariant.original_price
      : product.original_price;
  const discountPercent =
    displayOriginalPrice > displayDiscountedPrice
      ? Math.round(
          ((displayOriginalPrice - displayDiscountedPrice) /
            displayOriginalPrice) *
            100
        )
      : 0;

  const scrollToImage = (idx: number) => {
    const clamped = Math.max(0, Math.min(images.length - 1, idx));
    setActiveImage(clamped);
    if (galleryRef.current) {
      galleryRef.current.scrollTo({
        left: clamped * galleryRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  };

  const handleGalleryScroll = () => {
    if (!galleryRef.current) return;
    const w = galleryRef.current.clientWidth;
    if (w > 0) {
      const idx = Math.round(galleryRef.current.scrollLeft / w);
      if (idx !== activeImage) setActiveImage(idx);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(product.product_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore
    }
  };

  const trackClick = (action: "affiliate" | "whatsapp") => {
    fetch("/api/track-click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productCode: product.product_code, action }),
    }).catch(() => {});
  };

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hi ZÉRISE! I'd like to order ${product.product_code} — ${product.title} (Size: ${selectedSize}${selectedColorName ? `, Color: ${selectedColorName}` : ""}, Price: ₹${displayDiscountedPrice.toLocaleString("en-IN")}).`
  )}`;

  const specRows = [
    { label: "Category", value: product.category },
    { label: "Sub-Category", value: product.sub_category },
    { label: "Gender", value: product.gender },
    { label: "Fit Type", value: product.fit_type },
    { label: "Fabric / Material", value: product.fabric },
    { label: "Primary Color", value: product.color_tag },
    { label: "Occasion / Style", value: product.occasion },
    { label: "Care Instructions", value: product.care_instructions },
  ].filter((r) => Boolean(r.value));

  return (
    <main className="mx-auto w-full max-w-[1280px] px-3 pb-32 pt-4 sm:px-6 sm:pb-20">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]"
      >
        <Link href="/" className="hover:text-[var(--fg)]">
          Home
        </Link>
        <span>/</span>
        <Link
          href={`/category/${categoryToSlug(product.category || "all")}`}
          className="hover:text-[var(--fg)]"
        >
          {product.category || "Collection"}
        </Link>
        <span>/</span>
        <span className="font-mono text-[var(--fg)]">{product.product_code}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Swipeable Full-Width Gallery + Thumbnail Strip */}
        <div className="lg:col-span-6">
          <div className="liquid-glass relative aspect-[4/5] w-full overflow-hidden rounded-3xl">
            {images.length > 0 ? (
              <div
                ref={galleryRef}
                onScroll={handleGalleryScroll}
                className="scrollbar-hide flex h-full w-full snap-x snap-mandatory overflow-x-auto"
              >
                {images.map((src, idx) => (
                  <div
                    key={`${product.product_code}-pdp-${idx}`}
                    className="h-full w-full shrink-0 snap-center"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${product.title} view ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-[var(--muted)]">
                {product.product_code}
              </div>
            )}

            {images.length > 1 && (
              <>
                {activeImage > 0 && (
                  <button
                    type="button"
                    onClick={() => scrollToImage(activeImage - 1)}
                    aria-label="Previous photo"
                    className="liquid-glass absolute left-3 top-1/2 flex h-[44px] w-[44px] -translate-y-1/2 items-center justify-center rounded-full text-[var(--fg)]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}
                {activeImage < images.length - 1 && (
                  <button
                    type="button"
                    onClick={() => scrollToImage(activeImage + 1)}
                    aria-label="Next photo"
                    className="liquid-glass absolute right-3 top-1/2 flex h-[44px] w-[44px] -translate-y-1/2 items-center justify-center rounded-full text-[var(--fg)]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {images.length > 1 && (
            <div className="scrollbar-hide mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {images.map((src, idx) => (
                <button
                  key={`thumb-${idx}`}
                  type="button"
                  onClick={() => scrollToImage(idx)}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                    idx === activeImage
                      ? "border-[#D4AF37]"
                      : "border-transparent opacity-65"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`Thumbnail ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info, Sizes, Actions & Accordions */}
        <div className="lg:col-span-6 space-y-6">
          {/* Header Block */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {product.product_type === "affiliate" && product.platform ? (
                  <span className="liquid-glass rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--fg)]">
                    {product.platform}
                  </span>
                ) : (
                  <ZeriseLogo height={16} forceTheme="light" />
                )}
                <span className="text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                  {product.category}
                </span>
              </div>

              <TactileButton
                type="button"
                onClick={handleCopyCode}
                className="liquid-glass flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 font-mono text-xs font-medium text-[var(--fg)]"
              >
                <span>{product.product_code}</span>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[#D4AF37]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[var(--muted)]" />
                )}
              </TactileButton>
            </div>

            <h1 className="mt-3 text-2xl font-light tracking-tight text-[var(--fg)] sm:text-3xl">
              {product.title}
            </h1>
            {product.caption && (
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                {product.caption}
              </p>
            )}
          </div>

          {/* Pricing Block (Bold % OFF right in description/pricing block) */}
          <div className="liquid-glass-card rounded-2xl p-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-price text-2xl font-bold text-[var(--fg)]">
                ₹{displayDiscountedPrice.toLocaleString("en-IN")}
              </span>
              {displayOriginalPrice > displayDiscountedPrice && (
                <span className="font-price text-sm text-[var(--muted)] line-through">
                  ₹{displayOriginalPrice.toLocaleString("en-IN")}
                </span>
              )}
              {discountPercent > 0 && (
                <span className="font-price text-base font-extrabold text-[#D4AF37]">
                  {discountPercent}% OFF
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              Inclusive of all taxes
            </p>
          </div>

          {/* Color Variations Swatches (Screenshot 3 inspired) */}
          {colorVariants.length > 0 && (
            <div>
              <span className="mb-2.5 block text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)]">
                Color{selectedColorName ? `: ${selectedColorName}` : ""}
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.image_urls?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveColorIdx(null);
                      setActiveImage(0);
                    }}
                    className={`flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium ${
                      activeColorIdx === null
                        ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[var(--fg)]"
                        : "border-[var(--border)] text-[var(--muted)]"
                    }`}
                  >
                    <span>{product.color_tag || "Default"}</span>
                  </button>
                )}
                {colorVariants.map((cv, idx) => {
                  const active = activeColorIdx === idx;
                  return (
                    <button
                      key={`${cv.name}-${idx}`}
                      type="button"
                      onClick={() => {
                        setActiveColorIdx(idx);
                        setActiveImage(0);
                      }}
                      aria-label={`Select color ${cv.name}`}
                      className={`flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium ${
                        active
                          ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[var(--fg)]"
                          : "border-[var(--border)] text-[var(--fg)]"
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/20"
                        style={{ backgroundColor: cv.hex }}
                      />
                      <span>{cv.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector Pills */}
          {product.sizes && product.sizes.length > 0 && (
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)]">
                  Select Size
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="flex min-h-[44px] items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#D4AF37] underline underline-offset-4"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  <span>Size Guide</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => {
                  const active = selectedSize === sz;
                  return (
                    <TactileButton
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`min-h-[44px] min-w-[48px] rounded-full px-4 text-xs font-semibold ${
                        active
                          ? "bg-[var(--fg)] text-[var(--bg)]"
                          : "liquid-glass text-[var(--fg)] hover:border-[#D4AF37]"
                      }`}
                    >
                      {sz}
                    </TactileButton>
                  );
                })}
              </div>
            </div>
          )}

          {/* Primary Action Stack (Gold CTA inspired by Screenshot 3) */}
          <div className="space-y-2.5">
            {product.product_type === "affiliate" ? (
              <a
                href={product.affiliate_url || "#"}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackClick("affiliate")}
                className="block"
              >
                <TactileButton
                  type="button"
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 text-xs font-bold uppercase tracking-[0.2em] text-[#0A0A0A] shadow-sm"
                >
                  <span>Buy It</span>
                  <ArrowUpRight className="h-4 w-4" />
                </TactileButton>
              </a>
            ) : (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackClick("whatsapp")}
                className="block"
              >
                <TactileButton
                  type="button"
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 text-xs font-bold uppercase tracking-[0.2em] text-[#0A0A0A] shadow-sm"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Order on WhatsApp</span>
                </TactileButton>
              </a>
            )}

            {product.tryon_enabled && (
              <Link
                href={`/try-on/${encodeURIComponent(product.product_code)}`}
                className="block"
              >
                <TactileButton
                  type="button"
                  className="flex min-h-[50px] w-full items-center justify-center rounded-full border border-black/10 bg-white px-6 text-base font-light tracking-wide shadow-sm hover:border-[#D4AF37]"
                >
                  <span className="text-gold-flash">
                    Wear It Out
                  </span>
                </TactileButton>
              </Link>
            )}
          </div>

          {/* Screenshot 3 Inspired: 2-Column Liquid Glass Parameters & Details */}
          {specRows.length > 0 && (
            <div className="liquid-glass-card rounded-3xl p-4 sm:p-5">
              <h2 className="mb-3 text-sm font-semibold tracking-tight text-[var(--fg)]">
                Specifications
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex flex-col justify-between gap-1 rounded-2xl bg-white/80 px-3.5 py-2.5 text-xs shadow-xs ring-1 ring-black/5"
                  >
                    <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">
                      {row.label}
                    </span>
                    <span className="break-words text-xs font-semibold leading-snug text-[var(--fg)]">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Structured Info Accordions (Liquid Glass) */}
          <div className="space-y-2.5">
            {/* Description & Highlights */}
            <div className="liquid-glass-card overflow-hidden rounded-2xl">
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion(openAccordion === "details" ? null : "details")
                }
                className="flex min-h-[50px] w-full items-center justify-between px-4 text-left text-xs font-semibold text-[var(--fg)]"
              >
                <span>Materials, care &amp; highlights</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    openAccordion === "details" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openAccordion === "details" && (
                <div className="border-t border-[var(--border)] px-4 py-4 text-xs leading-relaxed text-[var(--muted)] space-y-3">
                  {product.description && <p>{product.description}</p>}
                  {product.highlights && product.highlights.length > 0 && (
                    <ul className="list-disc space-y-1.5 pl-4">
                      {product.highlights.map((h, i) => (
                        <li key={i} className="text-[var(--fg)]">
                          {h}
                        </li>
                      ))}
                    </ul>
                  )}
                  {!product.description &&
                    (!product.highlights || product.highlights.length === 0) && (
                      <p>Curated by Zérise Studio.</p>
                    )}
                </div>
              )}
            </div>

            {/* Shipping / Return / Order Note */}
            <div className="liquid-glass-card overflow-hidden rounded-2xl">
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion(
                    openAccordion === "shipping" ? null : "shipping"
                  )
                }
                className="flex min-h-[50px] w-full items-center justify-between px-4 text-left text-xs font-semibold text-[var(--fg)]"
              >
                <span>Deliveries &amp; returns</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    openAccordion === "shipping" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openAccordion === "shipping" && (
                <div className="border-t border-[var(--border)] px-4 py-4 text-xs leading-relaxed text-[var(--muted)]">
                  {product.shipping_note ||
                    (product.product_type === "affiliate"
                      ? `Fulfilled directly via ${product.platform?.toUpperCase() || "partner store"}. Standard merchant shipping and return policies apply.`
                      : "Direct Zérise Studio drop. Tap Order on WhatsApp to confirm availability, sizing, and dispatch.")}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Complete the Fit Hybrid Bundler */}
      {pairedProducts.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-medium tracking-tight text-[var(--fg)]">
              Complete the Fit
            </h2>
            <span className="text-xs font-medium text-[var(--muted)]">
              {pairedProducts.length} paired item
              {pairedProducts.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pairedProducts.map((item) => {
              const itemWaUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                `Hi Zérise! I want to order ${item.product_code} (${item.title}) — ₹${item.discounted_price} from Complete the Fit.`
              )}`;
              const platformLabel =
                item.product_type === "affiliate"
                  ? `Curated Pick • ${(item.platform || "partner").toUpperCase()}`
                  : "Zérise Product";
              const affiliateLabel =
                item.platform === "meesho"
                  ? "Add on Meesho ↗"
                  : "Add on Myntra ↗";

              return (
                <div
                  key={item.id}
                  className="liquid-glass-card flex flex-col justify-between gap-3 rounded-2xl p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <Link
                      href={`/product/${encodeURIComponent(item.product_code)}`}
                      className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-black/5"
                    >
                      {item.image_urls?.[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image_urls[0]}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                        {item.product_code} • {platformLabel}
                      </p>
                      <Link
                        href={`/product/${encodeURIComponent(item.product_code)}`}
                        className="mt-0.5 block truncate text-xs font-semibold text-[var(--fg)] hover:underline"
                      >
                        {item.title}
                      </Link>
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="font-price text-sm font-semibold text-[var(--fg)]">
                          ₹{item.discounted_price.toLocaleString("en-IN")}
                        </span>
                        {item.original_price > item.discounted_price && (
                          <span className="font-price text-[11px] text-[var(--muted)] line-through">
                            ₹{item.original_price.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {item.product_type === "affiliate" && item.affiliate_url ? (
                    <a
                      href={item.affiliate_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        fetch("/api/track-click", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            productCode: item.product_code,
                            action: "affiliate",
                            targetType: "bundle_item",
                            sourceContext: "complete_the_fit",
                          }),
                          keepalive: true,
                        }).catch(() => {});
                      }}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[var(--fg)] px-4 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--bg)] transition-transform active:scale-[0.97]"
                    >
                      {affiliateLabel}
                    </a>
                  ) : (
                    <a
                      href={itemWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        fetch("/api/track-click", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            productCode: item.product_code,
                            action: "whatsapp",
                            targetType: "bundle_item",
                            sourceContext: "complete_the_fit",
                          }),
                          keepalive: true,
                        }).catch(() => {});
                      }}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-black/15 bg-white/80 px-4 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--fg)] transition-transform active:scale-[0.97]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Order on WhatsApp</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bundle Total */}
          <div className="liquid-glass-card mt-3 flex items-center justify-between rounded-2xl px-4 py-3">
            <span className="text-xs font-medium text-[var(--muted)]">
              Complete Fit Total ({1 + pairedProducts.length} items)
            </span>
            <span className="font-price text-sm font-semibold text-[var(--fg)]">
              ₹
              {(
                product.discounted_price +
                pairedProducts.reduce(
                  (sum, item) => sum + (item.discounted_price || 0),
                  0
                )
              ).toLocaleString("en-IN")}
            </span>
          </div>
        </section>
      )}

      {/* You Might Also Like Strip */}
      {relatedProducts.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-lg font-medium tracking-tight text-[var(--fg)]">
            You Might Also Like
          </h2>
          <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:gap-5 sm:overflow-visible">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                className="w-[46vw] min-w-[168px] max-w-[240px] shrink-0 sm:w-auto sm:max-w-none"
              />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Bottom Action Dock */}
      <div className="liquid-glass pb-safe fixed inset-x-0 bottom-0 z-40 border-t px-3 pt-2.5 sm:hidden">
        <div className="flex items-center gap-2">
          <div className="min-w-[74px]">
            <p className="font-price text-sm font-semibold text-[var(--fg)]">
              ₹{displayDiscountedPrice.toLocaleString("en-IN")}
            </p>
            {displayOriginalPrice > displayDiscountedPrice && (
              <p className="font-price text-[10px] text-[var(--muted)] line-through">
                ₹{displayOriginalPrice.toLocaleString("en-IN")}
              </p>
            )}
          </div>

          {product.product_type === "affiliate" ? (
            <a
              href={product.affiliate_url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackClick("affiliate")}
              className="flex-1"
            >
              <TactileButton
                type="button"
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--fg)] px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--bg)]"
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
              onClick={() => trackClick("whatsapp")}
              className="flex-1"
            >
              <TactileButton
                type="button"
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--fg)] px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--bg)]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </TactileButton>
            </a>
          )}

          {product.tryon_enabled && (
            <Link href={`/try-on/${encodeURIComponent(product.product_code)}`}>
              <TactileButton
                type="button"
                className="flex min-h-[44px] items-center justify-center rounded-full border border-black/10 bg-white px-4 text-xs font-light tracking-wide shadow-sm"
              >
                <span className="text-gold-flash">Wear It Out</span>
              </TactileButton>
            </Link>
          )}
        </div>
      </div>

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
      />
    </main>
  );
}
