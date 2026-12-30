"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Copy, Sparkles } from "lucide-react";
import { Product } from "@/types/product";
import { TactileButton } from "./TactileButton";

interface ProductCardProps {
  product: Product;
  triesLeftToday?: number;
  className?: string;
}

export function ProductCard({
  product,
  triesLeftToday = 2,
  className = "",
}: ProductCardProps) {
  const [copied, setCopied] = useState(false);

  const coverImage = product.image_urls?.[0] || null;
  const discountPercent =
    product.original_price > product.discounted_price
      ? Math.round(
          ((product.original_price - product.discounted_price) /
            product.original_price) *
            100
        )
      : 0;

  const handleCopyCode = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(product.product_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className={`flex flex-col ${className}`}>
      <Link
        href={`/product/${encodeURIComponent(product.product_code)}`}
        className="liquid-glass group flex flex-1 flex-col overflow-hidden rounded-2xl transition-transform duration-200 active:scale-[0.98]"
      >
        {/* Fixed aspect-[4/5] Image Container (prevents layout shift on mobile) */}
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-black/5 dark:bg-white/5">
          {coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverImage}
              alt={product.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[11px] uppercase tracking-widest text-[var(--muted)]">
              {product.product_code}
            </div>
          )}

          {/* Top Left: Platform Badge */}
          <span className="liquid-glass absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--fg)]">
            {product.product_type === "affiliate" && product.platform
              ? product.platform
              : "Zérise"}
          </span>

          {/* Top Right: Solid Gold % OFF Badge */}
          {discountPercent > 0 && (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-[#D4AF37] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0A0A0A]">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Card Body */}
        <div className="flex flex-1 flex-col justify-between p-3 sm:p-3.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                {product.category || "Curation"}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label={`Copy ${product.product_code}`}
                className="flex min-h-[28px] items-center gap-1 font-mono text-[10px] font-medium text-[var(--muted)] hover:text-[var(--fg)]"
              >
                <span>{product.product_code}</span>
                {copied ? (
                  <Check className="h-3 w-3 text-[#D4AF37]" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            </div>

            <h3 className="mt-1 line-clamp-2 text-xs font-medium leading-snug text-[var(--fg)] sm:text-sm">
              {product.title}
            </h3>
          </div>

          {/* Pricing */}
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-sm font-semibold tracking-tight text-[var(--fg)] sm:text-base">
              ₹{product.discounted_price.toLocaleString("en-IN")}
            </span>
            {product.original_price > product.discounted_price && (
              <span className="text-[11px] text-[var(--muted)] line-through">
                ₹{product.original_price.toLocaleString("en-IN")}
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* Compact Wear It Out CTA */}
      {product.tryon_enabled && (
        <Link
          href={`/try-on/${encodeURIComponent(product.product_code)}`}
          className="mt-2 block"
        >
          <TactileButton
            type="button"
            className="liquid-glass flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full px-3 text-[11px] font-medium tracking-wide text-[var(--fg)] hover:border-[#D4AF37]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>
              Wear It Out •{" "}
              <strong className="font-semibold text-[#D4AF37]">
                {triesLeftToday} left
              </strong>
            </span>
          </TactileButton>
        </Link>
      )}
    </div>
  );
}
