"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { TactileButton } from "./TactileButton";

const IN_APP_UA_REGEX = /(Instagram|FBAN|FBAV|Line|Snapchat)/i;
const ANDROID_UA_REGEX = /Android/i;

export function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return IN_APP_UA_REGEX.test(navigator.userAgent);
}

function buildChromeIntentUrl(): string {
  const target =
    window.location.host + window.location.pathname + window.location.search;
  return `intent://${target}#Intent;scheme=https;package=com.android.chrome;end`;
}

export function InAppBrowserGuard() {
  const [open, setOpen] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const inApp = IN_APP_UA_REGEX.test(ua);
    const android = ANDROID_UA_REGEX.test(ua);
    setIsAndroid(android);

    const handleOpenRequest = () => {
      if (IN_APP_UA_REGEX.test(navigator.userAgent)) {
        setOpen(true);
      }
    };

    window.addEventListener("zr:open-external-browser", handleOpenRequest);

    let fallbackTimer: number | undefined;
    if (inApp) {
      if (android && !sessionStorage.getItem("zr_escape_tried")) {
        sessionStorage.setItem("zr_escape_tried", "1");
        window.location.href = buildChromeIntentUrl();
        fallbackTimer = window.setTimeout(() => {
          setOpen(true);
        }, 700);
      } else {
        setOpen(true);
      }
    }

    return () => {
      window.removeEventListener("zr:open-external-browser", handleOpenRequest);
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
    };
  }, []);

  if (!open) return null;

  const handleOpenChrome = () => {
    window.location.href = buildChromeIntentUrl();
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in some restricted webviews; hint below still guides user
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="zr-inapp-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 px-4 backdrop-blur-xs"
    >
      <div className="liquid-glass-card w-full max-w-sm rounded-3xl p-6 text-center">
        <h2
          id="zr-inapp-title"
          className="text-lg font-bold tracking-tight text-[var(--fg)]"
        >
          Open in Browser for Full Access
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
          Google Sign-In doesn&apos;t work inside Instagram&apos;s browser. Open
          zerise.in in Chrome or Safari to continue smoothly.
        </p>

        <div className="mt-6 flex flex-col items-center gap-3">
          {isAndroid ? (
            <TactileButton
              type="button"
              onClick={handleOpenChrome}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open in Chrome</span>
            </TactileButton>
          ) : (
            <TactileButton
              type="button"
              onClick={handleCopyLink}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[#D4AF37]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copied ? "Link Copied ✓" : "Copy Link"}</span>
            </TactileButton>
          )}

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-[40px] px-3 text-xs font-medium text-[var(--muted)] underline underline-offset-4 transition-colors hover:text-[var(--fg)]"
          >
            Continue browsing here
          </button>
        </div>

        <p className="mt-4 text-[11px] text-[var(--muted)]">
          Or tap ⋯ (top right) → Open in external browser
        </p>
      </div>
    </div>
  );
}
