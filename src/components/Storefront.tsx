"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Product } from "@/types/product";
import { ProductCard } from "./ProductCard";
import { SizeGuideModal } from "./SizeGuideModal";
import { TactileButton } from "./TactileButton";

interface StorefrontProps {
  products: Product[];
  whatsappNumber: string;
}

export function Storefront({ products, whatsappNumber }: StorefrontProps) {
  const [query, setQuery] = useState("");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      localStorage.setItem("zerise_ref", ref.trim().toUpperCase());
    }
  }, []);

  // Guest default: 2 free tries/day
  const triesLeftToday = 2;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.product_code.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        (p.description?.toLowerCase().includes(q) ?? false)
    );
  }, [products, query]);

  const curatedPicks = useMemo(
    () => filtered.filter((p) => p.product_type === "affiliate"),
    [filtered]
  );

  const zeriseProducts = useMemo(
    () => filtered.filter((p) => p.product_type === "resell"),
    [filtered]
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
      {/* Hero Section */}
      <section className="py-14 sm:py-20">
        <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[#D4AF37]">
          Editorial Curation &amp; Studio
        </p>
        <h1 className="mt-4 max-w-2xl text-3xl font-light tracking-tight text-[var(--fg)] sm:text-5xl sm:leading-[1.1]">
          Minimalist silhouettes. Curated for how you wear it.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
          Discover handpicked pieces from Myntra &amp; Meesho alongside Zérise Studio archive drops — and try any look on yourself in seconds with zero photo retention.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a href="#curated-picks">
            <TactileButton
              type="button"
              className="bg-[var(--fg)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
            >
              Curated Picks
            </TactileButton>
          </a>
          <a href="#zerise-products">
            <TactileButton
              type="button"
              className="theme-transition border border-[var(--border)] bg-[var(--surface)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--fg)] hover:border-[#D4AF37]"
            >
              Zérise Products
            </TactileButton>
          </a>
        </div>
      </section>

      {/* Minimal Search Bar Right Above Product Grids */}
      <section className="mb-12">
        <div className="theme-transition relative flex items-center border border-[var(--border)] bg-[var(--surface)] focus-within:border-[var(--fg)]">
          <Search className="ml-4 h-4 w-4 shrink-0 text-[var(--muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by product code (e.g. ZR-014) or title..."
            aria-label="Search products by code or title"
            className="w-full bg-transparent px-3.5 py-3.5 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="mr-3 flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--fg)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Section 01: Curated Picks (Myntra & Meesho) */}
      <section id="curated-picks" className="scroll-mt-24">
        <div className="mb-6 flex items-baseline justify-between border-b border-[var(--border)] pb-3">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D4AF37]">
              Section 01
            </span>
            <h2 className="mt-1 text-xl font-medium tracking-tight text-[var(--fg)] sm:text-2xl">
              Curated Picks
            </h2>
          </div>
          <span className="text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
            Myntra &amp; Meesho ({curatedPicks.length})
          </span>
        </div>

        {curatedPicks.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--muted)]">
            No Curated Picks match &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {curatedPicks.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                triesLeftToday={triesLeftToday}
                whatsappNumber={whatsappNumber}
                onOpenSizeGuide={() => setSizeGuideOpen(true)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Hairline Divider */}
      <hr className="my-16 border-t border-[var(--border)]" />

      {/* Section 02: Zérise Products (Direct Resell) */}
      <section id="zerise-products" className="scroll-mt-24">
        <div className="mb-6 flex items-baseline justify-between border-b border-[var(--border)] pb-3">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D4AF37]">
              Section 02
            </span>
            <h2 className="mt-1 text-xl font-medium tracking-tight text-[var(--fg)] sm:text-2xl">
              Zérise Products
            </h2>
          </div>
          <span className="text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
            Direct Studio ({zeriseProducts.length})
          </span>
        </div>

        {zeriseProducts.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--muted)]">
            No Zérise Products match &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {zeriseProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                triesLeftToday={triesLeftToday}
                whatsappNumber={whatsappNumber}
              />
            ))}
          </div>
        )}
      </section>

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
      />
    </main>
  );
}
