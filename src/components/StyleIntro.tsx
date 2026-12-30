"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TactileButton } from "./TactileButton";

interface StyleIntroProps {
  heroVideoUrl?: string | null;
}

export function StyleIntro({ heroVideoUrl }: StyleIntroProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const seen = sessionStorage.getItem("zerise_intro_seen") === "1";
    if (!seen) {
      setShow(true);
    }
  }, []);

  const handleStart = () => {
    sessionStorage.setItem("zerise_intro_seen", "1");
    setShow(false);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.section
          key="zerise-style-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
          className="fixed inset-0 z-50 flex flex-col justify-end overflow-hidden bg-[#0A0A0A]"
        >
          {/* Full-bleed editorial video (when uploaded) or model photo */}
          {heroVideoUrl ? (
            <video
              src={heroVideoUrl}
              poster="/hero-model.jpg"
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/hero-model.jpg"
              alt="Zérise Editorial Style"
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
          )}

          {/* Subtle bottom gradient scrim for crisp white typography */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
          />

          {/* Foreground Content */}
          <div className="pb-safe relative z-10 mx-auto w-full max-w-lg px-6 pb-8 text-center sm:pb-12">
            {/* 4-point Gold Sparkle */}
            <svg
              viewBox="0 0 24 24"
              fill="#D4AF37"
              className="mx-auto mb-3 h-7 w-7 drop-shadow-[0_2px_8px_rgba(212,175,55,0.6)]"
              aria-hidden="true"
            >
              <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z" />
            </svg>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Style Never Stops.
            </h1>

            {/* Realistic Glossy Pill Button */}
            <TactileButton
              type="button"
              onClick={handleStart}
              className="relative mt-6 flex min-h-[56px] w-full items-center justify-center overflow-hidden rounded-full border border-white/80 bg-white/85 px-6 text-sm font-bold tracking-wide text-[#0A0A0A] backdrop-blur-xl"
              style={{
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(242,242,245,0.88) 52%, rgba(225,225,230,0.82) 100%)",
                boxShadow:
                  "inset 0 2px 2px rgba(255,255,255,1), inset 0 -3px 6px rgba(0,0,0,0.14), 0 14px 34px rgba(0,0,0,0.35)",
              }}
            >
              {/* Top Gloss Specular Reflection */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-1 h-[44%] rounded-full bg-white/65 blur-[0.5px]"
              />
              <span className="relative z-10">Let&apos;s Start</span>
            </TactileButton>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
