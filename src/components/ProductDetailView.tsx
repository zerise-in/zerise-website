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
  Sparkles,
} from "lucide-react";
import { Product, categoryToSlug } from "@/types/product";
import { TactileButton } from "./TactileButton";
import { SizeGuideModal } from "./SizeGuideModal";
import { ProductCard } from "./ProductCard";

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  whatsappNumber: string;
}

export function ProductDetailView({
  product,
  relatedProducts,
  whatsappNumber,
}: ProductDetailViewProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(
    product.sizes?.[0] ?? "Free Size"
  );
  const [copied, setCopied] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<
    "details" | "specs" | "shipping" | null
  >("details");
  const galleryRef = useRef<HTMLDivElement>(null);

  const images = product.image_urls?.length > 0 ? product.image_urls : [];
  const discountPercent =
    product.original_price > product.discounted_price
      ? Math.round(
          ((product.original_price - product.discounted_price) /
            product.original_price) *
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
    `Hi ZÉRISE! I'd like to order ${product.product_code} — ${product.title} (Size: ${selectedSize}, Price: ₹${product.discounted_price.toLocaleString("en-IN")}).`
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

            {discountPercent > 0 && (
              <span className="absolute left-3.5 top-3.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0A0A0A]">
                {discountPercent}% OFF
              </span>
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
              <div className="flex items-center gap-2">
                <span className="liquid-glass rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--fg)]">
                  {product.product_type === "affiliate" && product.platform
                    ? product.platform
                    : "Zérise Studio"}
                </span>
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

          {/* Pricing Block */}
          <div className="liquid-glass rounded-2xl p-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
                ₹{product.discounted_price.toLocaleString("en-IN")}
              </span>
              {product.original_price > product.discounted_price && (
                <span className="text-sm text-[var(--muted)] line-through">
                  ₹{product.original_price.toLocaleString("en-IN")}
                </span>
              )}
              {discountPercent > 0 && (
                <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#0A0A0A]">
                  {discountPercent}% OFF
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              Inclusive of all taxes
            </p>
          </div>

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

          {/* Primary Action Stack (Desktop & Tablet, also visible on mobile) */}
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
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[var(--fg)] px-6 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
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
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[var(--fg)] px-6 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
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
                  className="liquid-glass flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)] hover:border-[#D4AF37]"
                >
                  <Sparkles className="h-4 w-4 text-[#D4AF37]" />
                  <span>Wear It Out • Try On Me</span>
                </TactileButton>
              </Link>
            )}
          </div>

          {/* Amazon-Style Structured Info Accordions (Liquid Glass) */}
          <div className="space-y-3 pt-2">
            {/* Description & Highlights */}
            <div className="liquid-glass overflow-hidden rounded-2xl">
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion(openAccordion === "details" ? null : "details")
                }
                className="flex min-h-[52px] w-full items-center justify-between px-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)]"
              >
                <span>Product Description &amp; Highlights</span>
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

            {/* Specifications Table */}
            {specRows.length > 0 && (
              <div className="liquid-glass overflow-hidden rounded-2xl">
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion(openAccordion === "specs" ? null : "specs")
                  }
                  className="flex min-h-[52px] w-full items-center justify-between px-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)]"
                >
                  <span>Specifications</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      openAccordion === "specs" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openAccordion === "specs" && (
                  <div className="border-t border-[var(--border)] px-4 py-3">
                    <dl className="divide-y divide-[var(--border)] text-xs">
                      {specRows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between py-2.5"
                        >
                          <dt className="text-[var(--muted)]">{row.label}</dt>
                          <dd className="font-medium text-[var(--fg)]">
                            {row.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            )}

            {/* Shipping / Return / Order Note */}
            <div className="liquid-glass overflow-hidden rounded-2xl">
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion(
                    openAccordion === "shipping" ? null : "shipping"
                  )
                }
                className="flex min-h-[52px] w-full items-center justify-between px-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)]"
              >
                <span>Shipping &amp; Order Note</span>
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
            <p className="text-sm font-semibold text-[var(--fg)]">
              ₹{product.discounted_price.toLocaleString("en-IN")}
            </p>
            {product.original_price > product.discounted_price && (
              <p className="text-[10px] text-[var(--muted)] line-through">
                ₹{product.original_price.toLocaleString("en-IN")}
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
                className="liquid-glass flex min-h-[44px] items-center gap-1 rounded-full border-[#D4AF37] px-3.5 text-[11px] font-semibold text-[#D4AF37]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Try On</span>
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
