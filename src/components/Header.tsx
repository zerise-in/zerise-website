"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Moon, Sun, User } from "lucide-react";
import { ZeriseLogo } from "./ZeriseLogo";
import { useTheme } from "./ThemeProvider";
import { TactileButton } from "./TactileButton";
import { playTactileClick } from "@/lib/sound";

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  const handleToggle = () => {
    playTactileClick("press");
    toggleTheme();
  };

  return (
    <header className="pt-safe sticky top-0 z-40 px-3 pt-2.5 sm:px-6">
      <div className="liquid-glass mx-auto flex h-14 max-w-[1280px] items-center justify-between rounded-full px-4 sm:px-6">
        {/* Left: zérise logo */}
        <Link
          href="/"
          aria-label="zérise home"
          className="flex min-h-[44px] items-center focus:outline-none"
        >
          <ZeriseLogo height={24} />
        </Link>

        {/* Right: Liquid Glass Pill Sun/Moon Toggle + Account Icon (44x44 min touch targets) */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggle}
            aria-label={
              isDark ? "Switch to light theme" : "Switch to dark theme"
            }
            className="liquid-glass relative flex h-[44px] w-[76px] cursor-pointer items-center justify-between rounded-full px-2 focus:outline-none"
          >
            <Sun
              className={`relative z-10 h-3.5 w-3.5 transition-colors ${
                !isDark ? "text-[#0A0A0A]" : "text-[var(--muted)]"
              }`}
              strokeWidth={2}
            />
            <Moon
              className={`relative z-10 h-3.5 w-3.5 transition-colors ${
                isDark ? "text-[#D4AF37]" : "text-[var(--muted)]"
              }`}
              strokeWidth={2}
            />
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className={`absolute top-1.5 h-8 w-8 rounded-full border border-[var(--glass-border)] shadow-sm ${
                isDark
                  ? "right-1.5 bg-white/15"
                  : "left-1.5 bg-black/10"
              }`}
            />
          </button>

          <Link href="/account" aria-label="Customer Account">
            <TactileButton
              type="button"
              className="liquid-glass flex h-[44px] w-[44px] items-center justify-center rounded-full text-[var(--fg)] hover:border-[#D4AF37]"
            >
              <User className="h-4 w-4" strokeWidth={1.75} />
            </TactileButton>
          </Link>
        </div>
      </div>
    </header>
  );
}
