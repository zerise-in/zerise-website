"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { ChevronRight } from "lucide-react";
import { playTactileClick } from "@/lib/sound";

interface StyleIntroProps {
  heroVideoUrl?: string | null;
}

export function StyleIntro({ heroVideoUrl }: StyleIntroProps) {
  const [show, setShow] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const [maxDrag, setMaxDrag] = useState(240);
  const x = useMotionValue(0);

  // Fade out the centered label as user slides left -> right
  const labelOpacity = useTransform(x, [0, maxDrag * 0.6], [1, 0]);

  useEffect(() => {
    const seen = sessionStorage.getItem("zerise_intro_seen") === "1";
    if (!seen) {
      setShow(true);
    }
  }, []);

  useEffect(() => {
    if (!show) return;
    const measure = () => {
      if (trackRef.current) {
        // Track width minus padding (12px) minus thumb width (46px)
        const available = trackRef.current.clientWidth - 12 - 46;
        setMaxDrag(Math.max(120, available));
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [show]);

  const handleUnlock = () => {
    playTactileClick("release");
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
          {/* Full-bleed editorial video */}
          {heroVideoUrl ? (
            <video
              src={heroVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[#0A0A0A]"
            />
          )}

          {/* Subtle bottom gradient scrim for crisp white typography */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
          />

          {/* Foreground Content */}
          <div className="pb-safe relative z-10 mx-auto w-full max-w-sm px-6 pb-8 text-center sm:pb-12">
            <h1 className="text-2xl font-medium tracking-tight text-white sm:text-3xl">
              Style Never Stops.
            </h1>

            {/* Rounded Liquid Glass Slide-to-Unlock Pill */}
            <div
              ref={trackRef}
              className="liquid-glass relative mt-5 flex h-[58px] w-full items-center rounded-full p-1.5 select-none overflow-hidden"
            >
              {/* Centered Label (matching Sign in font: font-light) */}
              <motion.span
                style={{ opacity: labelOpacity }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center pl-8 text-base font-light tracking-wide text-[#0A0A0A]"
              >
                Slide to Enter
              </motion.span>

              {/* Draggable Circular Thumb */}
              <motion.div
                drag="x"
                dragConstraints={{ left: 0, right: maxDrag }}
                dragElastic={0.04}
                dragSnapToOrigin
                style={{ x, touchAction: "none" }}
                whileTap={{ scale: 0.94 }}
                onDragStart={() => playTactileClick("press")}
                onDragEnd={(_, info) => {
                  if (info.offset.x >= maxDrag * 0.68 || x.get() >= maxDrag * 0.68) {
                    handleUnlock();
                  }
                }}
                aria-label="Slide right to enter"
                role="slider"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={0}
                className="relative z-10 flex h-[46px] w-[46px] cursor-grab items-center justify-center rounded-full bg-[#0A0A0A] text-white shadow-md active:cursor-grabbing"
              >
                <motion.div
                  animate={{ x: [0, 3, 0] }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
                </motion.div>
              </motion.div>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
