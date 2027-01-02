"use client";

import { useEffect, useRef } from "react";
import { ZeriseLogo } from "./ZeriseLogo";

interface HalftoneTryOnLoaderProps {
  previewUrl?: string | null;
}

const PALETTE = [
  "rgba(212, 175, 55, 0.92)", // Gold
  "rgba(245, 217, 126, 0.88)", // Warm champagne gold
  "rgba(255, 255, 255, 0.92)", // White
  "rgba(163, 163, 170, 0.78)", // Soft grey
  "rgba(38, 38, 42, 0.65)", // Light black / charcoal
];

export function HalftoneTryOnLoader({ previewUrl }: HalftoneTryOnLoaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const spacing = 14;
    const start = performance.now();

    const draw = (now: number) => {
      const t = prefersReducedMotion ? 0 : (now - start) * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Soft frosted veil so halftone dots pop cleanly over the uploaded photo
      ctx.fillStyle = "rgba(252, 251, 248, 0.28)";
      ctx.fillRect(0, 0, width, height);

      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * spacing + (r % 2 === 0 ? 0 : spacing * 0.5);
          const y = r * spacing;

          // Normalized coordinates
          const nx = x / Math.max(1, width);
          const ny = y / Math.max(1, height);

          // Wave 1: Bottom-Left -> Top-Right (nx increases, ny decreases)
          const waveBLtoTR = Math.sin((nx - ny) * 8.5 - t * 2.8);
          // Wave 2: Top-Right -> Bottom-Left (counter-flow)
          const waveTRtoBL = Math.sin((ny - nx) * 7.2 - t * 2.2 + 1.4);
          // Organic cross ripple
          const ripple = Math.cos((nx + ny) * 6.0 + t * 1.7);

          // Deterministic micro-glitch flicker per cell
          const cellHash = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
          const cellPhase = cellHash - Math.floor(cellHash);
          const glitchPulse = Math.sin(t * 7.5 + cellPhase * 30.0) > 0.94 ? 1.35 : 1.0;

          const energy =
            (waveBLtoTR * 0.42 + waveTRtoBL * 0.38 + ripple * 0.2 + 1) * 0.5;
          const radius = Math.max(0.6, energy * 4.8 * glitchPulse);

          // Pick color dynamically from Gold / White / Grey / Light Black
          const colorMix =
            (waveBLtoTR * 0.5 + waveTRtoBL * 0.5 + cellPhase * 0.8 + t * 0.35) % 1;
          const normMix = colorMix < 0 ? colorMix + 1 : colorMix;

          let colorIdx = 0;
          if (normMix < 0.36) colorIdx = 0; // Gold
          else if (normMix < 0.52) colorIdx = 1; // Champagne gold
          else if (normMix < 0.72) colorIdx = 2; // White
          else if (normMix < 0.87) colorIdx = 3; // Grey
          else colorIdx = 4; // Light black

          ctx.globalAlpha = 0.38 + energy * 0.55;
          ctx.fillStyle = PALETTE[colorIdx];
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(draw);
      }
    };

    animId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className="relative mx-auto flex aspect-[3/4] w-full max-w-md items-center justify-center overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#f7f5ef] shadow-[0_12px_36px_rgba(0,0,0,0.08)]">
      {previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Generating look"
          className="h-full w-full scale-[1.02] object-cover blur-[2px] brightness-95"
        />
      )}

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <div className="liquid-glass relative z-10 flex items-center gap-2.5 rounded-full px-5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
        <span className="h-2 w-2 animate-ping rounded-full bg-[#D4AF37]" />
        <ZeriseLogo height={16} forceTheme="light" />
      </div>
    </div>
  );
}
