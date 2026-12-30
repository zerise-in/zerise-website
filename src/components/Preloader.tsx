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
 * 0.0s - 0.5s: `zérise` wordmark fades in smoothly centered
 * 0.5s - 1.0s: Calm editorial hold
 * 1.0s - 1.7s: Crisp, tight 4-point golden star sparkle (#D4AF37) strictly on the `i`-dot
 * 1.7s - 2.1s: Clean fade out to reveal the storefront
 */
export function Preloader() {
  const [visible, setVisible] = useState(true);
  const [sparkling, setSparkling] = useState(false);

  useEffect(() => {
    const tSparkle = setTimeout(() => setSparkling(true), 1000);
    const tHide = setTimeout(() => setVisible(false), 1750);
    return () => {
      clearTimeout(tSparkle);
      clearTimeout(tHide);
    };
  }, []);

  const logoHeight = 64;
  const logoWidth = Math.round(logoHeight * (1503 / 579));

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
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="relative flex items-center justify-center"
            style={{ width: logoWidth, height: logoHeight }}
          >
            <ZeriseLogo height={logoHeight} forceTheme="light" />

            {/* Tight 4-point golden star sparkle strictly on the `i`-dot (56.4%, 9.2%) */}
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: "56.4%", top: "9.2%" }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.3, rotate: 0 }}
                animate={
                  sparkling
                    ? {
                        opacity: [0, 1, 0.9, 1, 0],
                        scale: [0.3, 1.35, 0.95, 1.25, 0.4],
                        rotate: [0, 45, 90],
                      }
                    : { opacity: 0, scale: 0.3, rotate: 0 }
                }
                transition={{ duration: 0.7, ease: "easeInOut" }}
                className="flex h-5 w-5 items-center justify-center"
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
 */
export function BrandLoader() {
  const logoHeight = 48;
  const logoWidth = Math.round(logoHeight * (1503 / 579));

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
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: "56.4%", top: "9.2%" }}
        >
          <motion.div
            animate={{
              opacity: [0.3, 1, 0.3],
              scale: [0.7, 1.3, 0.7],
              rotate: [0, 90, 180],
            }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
            className="flex h-4 w-4 items-center justify-center"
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
  label = "Draping your look...",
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
