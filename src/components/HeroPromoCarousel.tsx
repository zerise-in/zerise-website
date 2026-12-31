"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PromoBanner } from "@/types/product";

interface HeroPromoCarouselProps {
  banners: PromoBanner[];
}

export function HeroPromoCarousel({ banners }: HeroPromoCarouselProps) {
  const activeBanners = banners.filter((b) => b.is_active && b.image_url);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = activeBanners.length;
  const safeIndex = count > 0 ? index % count : 0;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    setPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (startX !== null && endX !== null && count > 1) {
      const diff = startX - endX;
      if (diff > 40) {
        setIndex((prev) => (prev + 1) % count);
      } else if (diff < -40) {
        setIndex((prev) => (prev - 1 + count) % count);
      }
    }
    touchStartX.current = null;
    setPaused(false);
  };

  return (
    <section
      aria-label="Featured Promotions"
      className="mb-7"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative overflow-hidden rounded-2xl border border-black/10 bg-white/60 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translate3d(-${safeIndex * 100}%, 0, 0)` }}
        >
          {activeBanners.map((banner, idx) => {
            const href = banner.cta_link?.trim() || "/shop/all";
            const isExternal = /^https?:\/\//i.test(href);
            const slideContent = (
              <div className="relative aspect-[16/8.5] w-full overflow-hidden sm:aspect-video">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={banner.image_url}
                  alt={banner.title}
                  loading={idx === 0 ? "eager" : "lazy"}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.01]"
                />
              </div>
            );

            return isExternal ? (
              <a
                key={banner.id}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={banner.title}
                className="block w-full shrink-0"
              >
                {slideContent}
              </a>
            ) : (
              <Link
                key={banner.id}
                href={href}
                aria-label={banner.title}
                className="block w-full shrink-0"
              >
                {slideContent}
              </Link>
            );
          })}
        </div>

        {count > 1 && (
          <div
            className="pointer-events-auto absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 backdrop-blur-md"
            role="tablist"
            aria-label="Banner slides"
          >
            {activeBanners.map((banner, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={banner.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Go to ${banner.title}`}
                  onClick={() => setIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    isActive
                      ? "w-5 bg-[#D4AF37] shadow-[0_0_6px_rgba(212,175,55,0.6)]"
                      : "w-1.5 bg-white/70 hover:bg-white"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
