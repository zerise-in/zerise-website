"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Sparkles, X } from "lucide-react";
import { CATEGORIES, Product, categoryToSlug } from "@/types/product";
import { ProductCard } from "./ProductCard";
import { TactileButton } from "./TactileButton";

interface StorefrontProps {
  products: Product[];
}

export function Storefront({ products }: StorefrontProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      localStorage.setItem("zerise_ref", ref.trim().toUpperCase());
    }
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.product_code.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.caption?.toLowerCase().includes(q) ?? false)
    );
  }, [products, query]);

  const featuredProduct = useMemo(
    () => products.find((p) => p.is_featured) ?? products[0] ?? null,
    [products]
  );

  const curatedPicks = useMemo(
    () => filtered.filter((p) => p.product_type === "affiliate"),
    [filtered]
  );

  const zeriseProducts = useMemo(
    () => filtered.filter((p) => p.product_type === "resell"),
    [filtered]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.category, (map.get(p.category) || 0) + 1);
    }
    return map;
  }, [products]);

  const tileCategories = CATEGORIES.filter((c) => c !== "All").slice(0, 6);

  return (
    <main className="mx-auto w-full max-w-[1280px] px-3 pb-20 pt-4 sm:px-6">
      {/* Embedded Real-Time Search Bar */}
      <section className="mb-4">
        <div className="liquid-glass flex min-h-[48px] items-center rounded-2xl px-3.5 focus-within:border-[#D4AF37]">
          <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Shirts, Kurtas, or ZR-014..."
            aria-label="Search products by category, title, or code"
            className="w-full bg-transparent px-3 py-3 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="flex h-[44px] w-[44px] items-center justify-center text-[var(--muted)] hover:text-[var(--fg)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Horizontal Scrollable Category Pill Strip */}
      <section className="mb-6">
        <div className="scrollbar-hide flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={`/category/${categoryToSlug(cat)}`}
              className="shrink-0"
            >
              <TactileButton
                type="button"
                className="liquid-glass flex min-h-[44px] items-center rounded-full px-4 text-xs font-medium tracking-wide text-[var(--fg)] hover:border-[#D4AF37]"
              >
                {cat}
              </TactileButton>
            </Link>
          ))}
        </div>
      </section>

      {/* Search Results Mode (when user types a query) */}
      {query.trim() ? (
        <section className="mb-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--fg)]">
              Search Results ({filtered.length})
            </h2>
          </div>
          {filtered.length === 0 ? (
            <div className="liquid-glass rounded-3xl p-8 text-center text-sm text-[var(--muted)]">
              No drops match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Featured Drop Hero Banner */}
          <section className="mb-10">
            {featuredProduct ? (
              <Link
                href={`/product/${encodeURIComponent(featuredProduct.product_code)}`}
                className="liquid-glass block overflow-hidden rounded-3xl p-4 sm:p-6"
              >
                <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-12">
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-black/5 sm:col-span-5 sm:max-h-[380px]">
                    {featuredProduct.image_urls?.[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={featuredProduct.image_urls[0]}
                        alt={featuredProduct.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-[#D4AF37] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#0A0A0A]">
                      Featured Drop
                    </span>
                  </div>

                  <div className="sm:col-span-7 sm:pl-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
                      {featuredProduct.product_code} • {featuredProduct.category}
                    </p>
                    <h1 className="mt-2 text-2xl font-light tracking-tight text-[var(--fg)] sm:text-4xl">
                      {featuredProduct.title}
                    </h1>
                    {featuredProduct.caption && (
                      <p className="mt-2 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
                        {featuredProduct.caption}
                      </p>
                    )}

                    <div className="mt-4 flex items-baseline gap-2.5">
                      <span className="text-xl font-semibold text-[var(--fg)]">
                        ₹{featuredProduct.discounted_price.toLocaleString("en-IN")}
                      </span>
                      {featuredProduct.original_price >
                        featuredProduct.discounted_price && (
                        <span className="text-xs text-[var(--muted)] line-through">
                          ₹{featuredProduct.original_price.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--fg)] px-5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]">
                        <span>Explore Look</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                      <span className="liquid-glass inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[var(--fg)]">
                        <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
                        <span>AI Try-On Ready</span>
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="liquid-glass rounded-3xl px-6 py-12 text-center sm:py-16">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
                  ZÉRISE • EDITORIAL CURATION &amp; STUDIO
                </p>
                <h1 className="mx-auto mt-3 max-w-xl text-2xl font-light tracking-tight text-[var(--fg)] sm:text-4xl">
                  Minimalist silhouettes. Curated for how you wear it.
                </h1>
                <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
                  New real Zérise drops arriving soon.
                </p>
              </div>
            )}
          </section>

          {/* Shop by Category (2-Column Mobile Grid) */}
          <section className="mb-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-medium tracking-tight text-[var(--fg)] sm:text-lg">
                Shop by Category
              </h2>
              <Link
                href="/category/all"
                className="flex min-h-[44px] items-center gap-1 text-xs font-medium uppercase tracking-[0.16em] text-[#D4AF37]"
              >
                <span>All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {tileCategories.map((cat) => {
                const count = categoryCounts.get(cat) || 0;
                return (
                  <Link
                    key={cat}
                    href={`/category/${categoryToSlug(cat)}`}
                    className="liquid-glass flex min-h-[76px] flex-col justify-between rounded-2xl p-3.5 transition-transform active:scale-[0.97] hover:border-[#D4AF37]"
                  >
                    <span className="text-xs font-semibold tracking-wide text-[var(--fg)]">
                      {cat}
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">
                      {count > 0 ? `${count} item${count === 1 ? "" : "s"}` : "Explore →"}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Section 01: Curated Picks (Myntra & Meesho Affiliate) */}
          <section id="curated-picks" className="mb-10 scroll-mt-24">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D4AF37]">
                  Section 01 • Myntra &amp; Meesho
                </span>
                <h2 className="text-lg font-medium tracking-tight text-[var(--fg)] sm:text-xl">
                  Curated Picks
                </h2>
              </div>
              <Link
                href="/category/curated-picks"
                className="flex min-h-[44px] items-center gap-1 text-xs font-medium uppercase tracking-[0.16em] text-[#D4AF37]"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {curatedPicks.length === 0 ? (
              <div className="liquid-glass rounded-2xl p-8 text-center text-xs text-[var(--muted)]">
                New real Zérise drops arriving soon.
              </div>
            ) : (
              <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:gap-5 sm:overflow-visible">
                {curatedPicks.slice(0, 8).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    className="w-[46vw] min-w-[168px] max-w-[240px] shrink-0 sm:w-auto sm:max-w-none"
                  />
                ))}
              </div>
            )}
          </section>

          {/* Section 02: Zérise Products (Direct Reselling) */}
          <section id="zerise-products" className="scroll-mt-24">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D4AF37]">
                  Section 02 • Direct Studio
                </span>
                <h2 className="text-lg font-medium tracking-tight text-[var(--fg)] sm:text-xl">
                  Zérise Products
                </h2>
              </div>
              <Link
                href="/category/zerise-products"
                className="flex min-h-[44px] items-center gap-1 text-xs font-medium uppercase tracking-[0.16em] text-[#D4AF37]"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {zeriseProducts.length === 0 ? (
              <div className="liquid-glass rounded-2xl p-8 text-center text-xs text-[var(--muted)]">
                New real Zérise drops arriving soon.
              </div>
            ) : (
              <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:gap-5 sm:overflow-visible">
                {zeriseProducts.slice(0, 8).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    className="w-[46vw] min-w-[168px] max-w-[240px] shrink-0 sm:w-auto sm:max-w-none"
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
