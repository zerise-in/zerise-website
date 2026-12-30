"use client";

import React from "react";
import Link from "next/link";
import { User } from "lucide-react";
import { ZeriseLogo } from "./ZeriseLogo";
import { TactileButton } from "./TactileButton";

export function Header() {
  return (
    <header className="pt-safe sticky top-0 z-40">
      {/* Soft black fade behind the floating bar when scrolling */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/30 via-black/10 to-transparent"
      />

      <div className="relative mx-auto max-w-[1280px] px-3 pt-4 sm:px-6 sm:pt-5">
        <div className="liquid-glass flex h-14 items-center justify-between rounded-full px-4 sm:px-6">
          {/* Left: zérise logo */}
          <Link
            href="/"
            aria-label="zérise home"
            className="flex min-h-[44px] items-center focus:outline-none"
          >
            <ZeriseLogo height={24} forceTheme="light" />
          </Link>

          {/* Right: Account Icon (44x44 min touch target) */}
          <Link href="/account" aria-label="Account">
            <TactileButton
              type="button"
              className="liquid-glass flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#0A0A0A] hover:border-[#D4AF37]"
            >
              <User className="h-4 w-4" strokeWidth={1.75} />
            </TactileButton>
          </Link>
        </div>
      </div>
    </header>
  );
}
