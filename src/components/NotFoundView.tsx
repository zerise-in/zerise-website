"use client";

import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { TactileButton } from "./TactileButton";
import { ZeriseLogo } from "./ZeriseLogo";

export function NotFoundView() {
  return (
    <main className="relative mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <style jsx>{`
        @keyframes nfFadeUp {
          0% {
            opacity: 0;
            transform: translateY(18px) scale(0.98);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes nfFloat {
          0%,
          100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-7px);
          }
        }
        @keyframes nfGoldLine {
          0% {
            transform: scaleX(0);
            opacity: 0;
          }
          100% {
            transform: scaleX(1);
            opacity: 1;
          }
        }
        @keyframes nfGlowPulse {
          0%,
          100% {
            opacity: 0.45;
            transform: scale(0.96);
          }
          50% {
            opacity: 0.85;
            transform: scale(1.06);
          }
        }
        .nf-card {
          animation: nfFadeUp 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .nf-digits {
          animation: nfFloat 4.8s ease-in-out infinite;
        }
        .nf-line {
          animation: nfGoldLine 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both;
        }
        .nf-glow {
          animation: nfGlowPulse 5.2s ease-in-out infinite;
        }
        .nf-copy {
          animation: nfFadeUp 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.14s both;
        }
        .nf-actions {
          animation: nfFadeUp 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.24s both;
        }
        @media (prefers-reduced-motion: reduce) {
          .nf-card,
          .nf-digits,
          .nf-line,
          .nf-glow,
          .nf-copy,
          .nf-actions {
            animation: none !important;
          }
        }
      `}</style>

      <section className="nf-card liquid-glass-card relative w-full overflow-hidden rounded-[2rem] px-6 py-12 sm:px-10 sm:py-14">
        {/* Soft ambient gold halo */}
        <div
          aria-hidden="true"
          className="nf-glow pointer-events-none absolute left-1/2 top-12 h-36 w-56 -translate-x-1/2 rounded-full bg-[#D4AF37]/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col items-center">
          <ZeriseLogo height={20} forceTheme="light" className="opacity-85" />

          <div className="nf-digits mt-6 select-none">
            <span className="font-price bg-gradient-to-b from-[#0A0A0A] via-[#2C2514] to-[#D4AF37] bg-clip-text text-7xl font-bold tracking-tight text-transparent sm:text-8xl">
              404
            </span>
          </div>

          <div className="nf-line mt-4 h-[1.5px] w-16 origin-center rounded-full bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />

          <div className="nf-copy mt-6 space-y-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
              Page Not Found
            </h1>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-[var(--muted)]">
              This page isn&apos;t built yet or the link has moved. Return to our
              curated storefront to keep exploring.
            </p>
          </div>

          <div className="nf-actions mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/" className="w-full sm:w-auto">
              <TactileButton
                type="button"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-7 text-xs font-bold uppercase tracking-[0.18em] text-white shadow-[0_8px_24px_rgba(0,0,0,0.14)]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Home</span>
              </TactileButton>
            </Link>

            <Link href="/category/all" className="w-full sm:w-auto">
              <TactileButton
                type="button"
                className="liquid-glass flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-7 text-xs font-bold uppercase tracking-[0.18em] text-[var(--fg)]"
              >
                <Compass className="h-4 w-4 text-[#D4AF37]" />
                <span>Browse Looks</span>
              </TactileButton>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
