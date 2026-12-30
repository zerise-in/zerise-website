"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { Product } from "@/types/product";
import { TactileButton } from "./TactileButton";
import { ZeriseLogo } from "./ZeriseLogo";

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
        className="liquid-glass-card group flex flex-1 flex-col overflow-hidden rounded-2xl transition-transform duration-200 active:scale-[0.98]"
      >
        {/* Clean aspect-[4/5] Image Container — zero cluttered badges on top */}
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-black/5">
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
        </div>

        {/* Card Body */}
        <div className="flex flex-1 flex-col justify-between p-3 sm:p-3.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              {product.product_type === "affiliate" && product.platform ? (
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                  {product.platform}
                </span>
              ) : (
                <ZeriseLogo height={12} forceTheme="light" />
              )}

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

            <h3 className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug text-[var(--fg)] sm:text-sm">
              {product.title}
            </h3>
          </div>

          {/* Pricing + Prominent Bold % OFF in description area */}
          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <span className="text-sm font-bold tracking-tight text-[var(--fg)] sm:text-base">
              ₹{product.discounted_price.toLocaleString("en-IN")}
            </span>
            {product.original_price > product.discounted_price && (
              <span className="text-[11px] text-[var(--muted)] line-through">
                ₹{product.original_price.toLocaleString("en-IN")}
              </span>
            )}
            {discountPercent > 0 && (
              <span className="text-xs font-extrabold tracking-tight text-[#D4AF37]">
                {discountPercent}% OFF
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* Bold Sans-Serif White Pill with Black <-> Gold Flashing Text (No Sparkle Icon) */}
      {product.tryon_enabled && (
        <Link
          href={`/try-on/${encodeURIComponent(product.product_code)}`}
          className="mt-2 block"
        >
          <TactileButton
            type="button"
            className="flex min-h-[44px] w-full items-center justify-center rounded-full border border-black/10 bg-white px-4 text-xs font-extrabold uppercase tracking-wider shadow-sm hover:border-[#D4AF37]"
          >
            <span className="text-gold-flash">
              Wear It Out • {triesLeftToday} left
            </span>
          </TactileButton>
        </Link>
      )}
    </div>
  );
}
