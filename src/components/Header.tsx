"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ZeriseLogo } from "./ZeriseLogo";
import { TactileButton } from "./TactileButton";

export function Header() {
  const [showSantaHat, setShowSantaHat] = useState(false);

  useEffect(() => {
    if (window.location.pathname.startsWith("/zr-studio-vault")) {
      setShowSantaHat(false);
      return;
    }
    let mounted = true;
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("site_settings")
          .select("active_hanging")
          .eq("id", 1)
          .maybeSingle();
        if (mounted) {
          setShowSantaHat(
            data?.active_hanging === "new_year" ||
              data?.active_hanging === "christmas"
          );
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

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
            <span className="relative inline-flex items-center">
              {showSantaHat && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/decorations/santa-hat.png"
                  alt=""
                  aria-hidden="true"
                  className="zerise-hat-tilt pointer-events-none absolute -left-2.5 -top-3.5 z-10 h-6 w-6 object-contain sm:-left-3 sm:-top-4 sm:h-7 sm:w-7"
                />
              )}
              <ZeriseLogo height={24} forceTheme="light" />
            </span>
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
