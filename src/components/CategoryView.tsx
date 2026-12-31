"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowUpDown, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, Product, categoryToSlug } from "@/types/product";
import { ProductCard } from "./ProductCard";
import { TactileButton } from "./TactileButton";

interface CategoryViewProps {
  slug: string;
  title: string;
  products: Product[];
}

type SortOption = "newest" | "price_asc" | "price_desc" | "discount";
type SourceFilter = "all" | "affiliate" | "resell";

const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Free Size"];
const GENDERS = ["All", "Men", "Women", "Kids", "Unisex"];

export function CategoryView({ slug, title, products }: CategoryViewProps) {
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [genderFilter, setGenderFilter] = useState<string>("All");
  const [sizeFilter, setSizeFilter] = useState<string | null>(null);
  const [colorFilter, setColorFilter] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<
    "all" | "under999" | "1000to2499" | "above2500"
  >("all");

  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const dynamicColors = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.color_tag?.trim()) set.add(p.color_tag.trim());
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (sourceFilter !== "all" && p.product_type !== sourceFilter) {
        return false;
      }
      if (
        genderFilter !== "All" &&
        (p.gender || "Unisex").toLowerCase() !== genderFilter.toLowerCase()
      ) {
        return false;
      }
      if (sizeFilter && !(p.sizes || []).includes(sizeFilter)) {
        return false;
      }
      if (
        colorFilter &&
        (p.color_tag || "").toLowerCase() !== colorFilter.toLowerCase()
      ) {
        return false;
      }
      if (priceRange === "under999" && p.discounted_price >= 1000) return false;
      if (
        priceRange === "1000to2499" &&
        (p.discounted_price < 1000 || p.discounted_price > 2499)
      ) {
        return false;
      }
      if (priceRange === "above2500" && p.discounted_price < 2500) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") return a.discounted_price - b.discounted_price;
      if (sortBy === "price_desc") return b.discounted_price - a.discounted_price;
      if (sortBy === "discount") {
        const dA =
          a.original_price > 0
            ? (a.original_price - a.discounted_price) / a.original_price
            : 0;
        const dB =
          b.original_price > 0
            ? (b.original_price - b.discounted_price) / b.original_price
            : 0;
        return dB - dA;
      }
      return 0; // newest (already sorted by created_at desc)
    });
  }, [
    products,
    sourceFilter,
    genderFilter,
    sizeFilter,
    colorFilter,
    priceRange,
    sortBy,
  ]);

  const activeFilterCount =
    (sourceFilter !== "all" ? 1 : 0) +
    (genderFilter !== "All" ? 1 : 0) +
    (sizeFilter ? 1 : 0) +
    (colorFilter ? 1 : 0) +
    (priceRange !== "all" ? 1 : 0);

  const resetFilters = () => {
    setSourceFilter("all");
    setGenderFilter("All");
    setSizeFilter(null);
    setColorFilter(null);
    setPriceRange("all");
  };

  return (
    <main className="mx-auto w-full max-w-[1280px] px-3 pb-20 pt-4 sm:px-6">
      {/* Top Breadcrumb & Title */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Home</span>
        </Link>
        <span className="text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
          {filteredProducts.length} item{filteredProducts.length === 1 ? "" : "s"}
        </span>
      </div>

      <h1 className="mb-4 text-2xl font-light tracking-tight text-[var(--fg)] sm:text-3xl">
        {title}
      </h1>

      {/* Horizontal Category Switcher */}
      <div className="scrollbar-hide mb-4 flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const catSlug = categoryToSlug(cat);
          const active = catSlug === slug.toLowerCase();
          return (
            <Link key={cat} href={`/category/${catSlug}`} className="shrink-0">
              <span
                className={`flex min-h-[44px] items-center rounded-full px-4 text-xs font-medium tracking-wide ${
                  active
                    ? "bg-[#D4AF37] font-semibold text-[#0A0A0A]"
                    : "liquid-glass text-[var(--fg)]"
                }`}
              >
                {cat}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Sticky Liquid Glass Sort & Filter Bar */}
      <div className="sticky top-[72px] z-30 mb-5 flex items-center gap-2.5">
        <TactileButton
          type="button"
          onClick={() => setSortOpen(true)}
          className="liquid-glass flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 text-xs font-medium uppercase tracking-[0.14em] text-[var(--fg)]"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span>Sort</span>
        </TactileButton>

        <TactileButton
          type="button"
          onClick={() => setFilterOpen(true)}
          className="liquid-glass flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 text-xs font-medium uppercase tracking-[0.14em] text-[var(--fg)]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span>
            Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </span>
        </TactileButton>
      </div>

      {/* 2-Column Mobile Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="liquid-glass rounded-3xl p-10 text-center text-sm text-[var(--muted)]">
          New real Zérise drops arriving soon.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Sort Bottom Sheet */}
      <AnimatePresence>
        {sortOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSortOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass pb-safe w-full max-w-md rounded-t-3xl p-5 sm:rounded-3xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--fg)]">
                  Sort By
                </h3>
                <button
                  type="button"
                  onClick={() => setSortOpen(false)}
                  aria-label="Close sort"
                  className="flex h-[44px] w-[44px] items-center justify-center text-[var(--muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                {(
                  [
                    { id: "newest", label: "Newest First" },
                    { id: "price_asc", label: "Price: Low to High" },
                    { id: "price_desc", label: "Price: High to Low" },
                    { id: "discount", label: "Biggest Discount" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSortBy(opt.id);
                      setSortOpen(false);
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-2xl px-4 text-xs font-medium ${
                      sortBy === opt.id
                        ? "bg-[#D4AF37] font-semibold text-[#0A0A0A]"
                        : "border border-[var(--border)] text-[var(--fg)]"
                    }`}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Bottom Sheet */}
      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFilterOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass pb-safe max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--fg)]">
                  Filters
                </h3>
                <div className="flex items-center gap-2">
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-xs uppercase tracking-wider text-[#D4AF37]"
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFilterOpen(false)}
                    aria-label="Close filters"
                    className="flex h-[44px] w-[44px] items-center justify-center text-[var(--muted)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-5 text-xs">
                {/* Source */}
                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                    Collection
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "affiliate", label: "Curated Picks" },
                        { id: "resell", label: "Zérise Products" },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSourceFilter(s.id)}
                        className={`min-h-[44px] rounded-full px-4 font-medium ${
                          sourceFilter === s.id
                            ? "bg-[#D4AF37] text-[#0A0A0A]"
                            : "border border-[var(--border)] text-[var(--fg)]"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Gender */}
                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                    Gender
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {GENDERS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGenderFilter(g)}
                        className={`min-h-[44px] rounded-full px-4 font-medium ${
                          genderFilter === g
                            ? "bg-[#D4AF37] text-[#0A0A0A]"
                            : "border border-[var(--border)] text-[var(--fg)]"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size */}
                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                    Size
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ALL_SIZES.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          setSizeFilter(sizeFilter === sz ? null : sz)
                        }
                        className={`min-h-[44px] rounded-full px-3.5 font-medium ${
                          sizeFilter === sz
                            ? "bg-[#D4AF37] text-[#0A0A0A]"
                            : "border border-[var(--border)] text-[var(--fg)]"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dynamic Colors */}
                {dynamicColors.length > 0 && (
                  <div>
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                      Color
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {dynamicColors.map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() =>
                            setColorFilter(colorFilter === col ? null : col)
                          }
                          className={`min-h-[44px] rounded-full px-4 font-medium ${
                            colorFilter === col
                              ? "bg-[#D4AF37] text-[#0A0A0A]"
                              : "border border-[var(--border)] text-[var(--fg)]"
                          }`}
                        >
                          {col}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Price Range */}
                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                    Price Range
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: "all", label: "Any" },
                        { id: "under999", label: "Under ₹999" },
                        { id: "1000to2499", label: "₹1,000 – ₹2,499" },
                        { id: "above2500", label: "₹2,500+" },
                      ] as const
                    ).map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => setPriceRange(pr.id)}
                        className={`min-h-[44px] rounded-full px-4 font-medium ${
                          priceRange === pr.id
                            ? "bg-[#D4AF37] text-[#0A0A0A]"
                            : "border border-[var(--border)] text-[var(--fg)]"
                        }`}
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <TactileButton
                type="button"
                onClick={() => setFilterOpen(false)}
                className="mt-6 min-h-[48px] w-full rounded-full bg-[var(--fg)] text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
              >
                Show {filteredProducts.length} Item
                {filteredProducts.length === 1 ? "" : "s"}
              </TactileButton>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
