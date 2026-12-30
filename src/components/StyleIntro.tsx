"use client";

import React, { useEffect, useState } from "react";
import { Coda } from "next/font/google";
import { AnimatePresence, motion } from "framer-motion";
import { TactileButton } from "./TactileButton";

const coda = Coda({
  weight: ["800"],
  subsets: ["latin"],
});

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
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Style Never Stops.
            </h1>

            {/* Normal Liquid Glass Pill Button with Coda Bold Uppercase + Black/Gold Flash */}
            <TactileButton
              type="button"
              onClick={handleStart}
              className={`${coda.className} liquid-glass mt-6 flex min-h-[54px] w-full items-center justify-center rounded-full px-6 text-sm font-extrabold uppercase tracking-[0.2em]`}
            >
              <span className="text-gold-flash">LET&apos;S START</span>
            </TactileButton>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
