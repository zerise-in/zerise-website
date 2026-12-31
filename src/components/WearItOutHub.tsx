"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { Product } from "@/types/product";
import { TryOnStudio } from "./TryOnStudio";
import { createClient } from "@/lib/supabase/client";

interface WearItOutHubProps {
  products: Product[];
  whatsappNumber: string;
}

export function WearItOutHub({ products, whatsappNumber }: WearItOutHubProps) {
  const [filter, setFilter] = useState<"all" | "affiliate" | "resell">("all");
  const [selectedId, setSelectedId] = useState<string>(products[0]?.id ?? "");
  const [creditsLeft, setCreditsLeft] = useState<number>(2);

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
            .select("daily_tries_used, daily_limit, bonus_credits, bonus_tries")
            .eq("id", user.id)
            .maybeSingle();
          if (prof) {
            const total =
              (prof.daily_limit || 10) +
              (prof.bonus_credits || 0) +
              (prof.bonus_tries || 0);
            setCreditsLeft(Math.max(0, total - (prof.daily_tries_used || 0)));
          }
        } else {
          const todayKey = `zerise_guest_tries_${new Date()
            .toISOString()
            .slice(0, 10)}`;
          const used = parseInt(localStorage.getItem(todayKey) || "0", 10);
          setCreditsLeft(Math.max(0, 2 - used));
        }
      } catch {
        // Default 2
      }
    })();
  }, []);

  const visibleProducts = products.filter((p) =>
    filter === "all" ? true : p.product_type === filter
  );
  const selectedProduct =
    visibleProducts.find((p) => p.id === selectedId) ??
    visibleProducts[0] ??
    products[0];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Store</span>
        </Link>

        <Link
          href="/referrals"
          className="liquid-glass inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 text-xs font-semibold text-[var(--fg)]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span className="font-price">{creditsLeft}</span>
          <span>Try-On Credits</span>
        </Link>
      </div>

      <section className="liquid-glass-card mb-8 rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--fg)] sm:text-2xl">
              Wear It Out — Select an Outfit
            </h1>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Choose any piece from Curated Picks or Zérise, then upload a clear
              photo of yourself below.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "affiliate", label: "Curated Picks" },
                { id: "resell", label: "zérise" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[34px] rounded-full px-3.5 text-[11px] font-semibold transition-colors ${
                  filter === tab.id
                    ? "bg-[#0A0A0A] text-white"
                    : "border border-black/10 bg-white/80 text-[var(--fg)] hover:border-[#D4AF37]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleProducts.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--muted)]">
            No try-on enabled products available in this filter yet.
          </p>
        ) : (
          <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-2">
            {visibleProducts.map((item) => {
              const active = selectedProduct?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`group relative w-32 shrink-0 overflow-hidden rounded-2xl border p-2 text-left transition-all ${
                    active
                      ? "border-[#D4AF37] bg-white shadow-[0_6px_18px_rgba(212,175,55,0.18)]"
                      : "border-black/10 bg-white/75 hover:border-[#D4AF37]/60"
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[var(--surface)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image_urls[0] || "/categories/all.png"}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    {active && (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A0A0A]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <p className="mt-2 truncate font-mono text-[10px] font-semibold text-[#D4AF37]">
                    {item.product_code}
                  </p>
                  <p className="truncate text-[11px] font-semibold text-[var(--fg)]">
                    {item.title}
                  </p>
                  <p className="font-price text-[11px] font-bold text-[var(--fg)]">
                    ₹{item.discounted_price}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {selectedProduct && (
        <TryOnStudio
          key={selectedProduct.id}
          product={selectedProduct}
          whatsappNumber={whatsappNumber}
        />
      )}
    </main>
  );
}
