"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ZeriseLogo } from "./ZeriseLogo";

function FourPointSparkle({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="#D4AF37"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z" />
    </svg>
  );
}

/**
 * V2 Preloader (2.1s):
 * - Masks out the static `i`-dot cleanly so ONLY the golden 4-point star sparkle
 *   is visible in place of the `i`-dot.
 */
export function Preloader() {
  const [visible, setVisible] = useState(true);
  const [sparkling, setSparkling] = useState(false);

  useEffect(() => {
    const tSparkle = setTimeout(() => setSparkling(true), 300);
    const tHide = setTimeout(() => setVisible(false), 1750);
    return () => {
      clearTimeout(tSparkle);
      clearTimeout(tHide);
    };
  }, []);

  const logoHeight = 64;
  const logoWidth = Math.round(logoHeight * (1503 / 579));
  const dotMaskSize = Math.ceil(logoHeight * 0.185);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="zerise-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white"
          aria-label="Loading zérise"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="relative flex items-center justify-center"
            style={{ width: logoWidth, height: logoHeight }}
          >
            <ZeriseLogo height={logoHeight} forceTheme="light" />

            {/* White mask covering the static `i`-dot + Gold 4-point sparkle ONLY */}
            <div
              className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              style={{ left: "56.4%", top: "9.2%" }}
            >
              <span
                aria-hidden="true"
                className="absolute rounded-full bg-white"
                style={{ width: dotMaskSize, height: dotMaskSize }}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.4, rotate: 0 }}
                animate={
                  sparkling
                    ? {
                        opacity: [0.4, 1, 0.85, 1],
                        scale: [0.6, 1.3, 0.95, 1.2],
                        rotate: [0, 45, 90],
                      }
                    : { opacity: 0, scale: 0.4, rotate: 0 }
                }
                transition={{ duration: 1.1, ease: "easeInOut" }}
                className="relative z-10 flex h-5 w-5 items-center justify-center"
              >
                <FourPointSparkle className="h-5 w-5 drop-shadow-[0_0_6px_rgba(212,175,55,0.85)]" />
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Reusable full-area brand loader (replaces all static "Loading..." text).
 * Masks out the static `i`-dot so only the golden sparkle animates.
 */
export function BrandLoader() {
  const logoHeight = 48;
  const logoWidth = Math.round(logoHeight * (1503 / 579));
  const dotMaskSize = Math.ceil(logoHeight * 0.19);

  return (
    <div
      className="flex min-h-[55vh] w-full flex-1 items-center justify-center"
      aria-label="Loading zérise"
    >
      <div
        className="relative flex items-center justify-center"
        style={{ width: logoWidth, height: logoHeight }}
      >
        <ZeriseLogo height={logoHeight} forceTheme="light" />
        <div
          className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          style={{ left: "56.4%", top: "9.2%" }}
        >
          <span
            aria-hidden="true"
            className="absolute rounded-full bg-white"
            style={{ width: dotMaskSize, height: dotMaskSize }}
          />
          <motion.div
            animate={{
              opacity: [0.5, 1, 0.5],
              scale: [0.75, 1.3, 0.75],
              rotate: [0, 90, 180],
            }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
            className="relative z-10 flex h-4 w-4 items-center justify-center"
          >
            <FourPointSparkle className="h-4 w-4 drop-shadow-[0_0_6px_rgba(212,175,55,0.85)]" />
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact golden `i`-dot sparkle loader for AI Virtual Try-On processing.
 */
export function GoldDotLoader({
  label = "",
}: {
  label?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-8">
      <BrandLoader />
      {label && (
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">
          {label}
        </p>
      )}
    </div>
  );
}
