"use client";

import React, { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { TactileButton } from "./TactileButton";
import { isInAppBrowser } from "./InAppBrowserGuard";

interface GoogleCredentialResponse {
  credential: string;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (res: GoogleCredentialResponse) => void;
            nonce?: string;
            use_fedcm_for_prompt?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_black" | "filled_blue";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with";
              width?: number;
              shape?: "rectangular" | "pill";
            }
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onSuccess: () => Promise<void> | void;
  onError: (msg: string) => void;
  fallbackRedirectPath: string;
  label?: string;
}

async function generateNonce(): Promise<{ raw: string; hashed: string }> {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const encoder = new TextEncoder();
  const encoded = encoder.encode(raw);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashed = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

export function GoogleSignInButton({
  onSuccess,
  onError,
  fallbackRedirectPath,
  label = "Continue with Google",
}: GoogleSignInButtonProps) {
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState(false);
  const [busy, setBusy] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    const initAndRender = async () => {
      if (cancelled || !window.google?.accounts?.id || !buttonContainerRef.current) {
        return;
      }

      const { raw, hashed } = await generateNonce();
      if (cancelled || !buttonContainerRef.current) return;

      const supabase = createClient();
      window.google.accounts.id.initialize({
        client_id: clientId,
        nonce: hashed,
        use_fedcm_for_prompt: true,
        callback: async (response: GoogleCredentialResponse) => {
          setBusy(true);
          try {
            const { error } = await supabase.auth.signInWithIdToken({
              provider: "google",
              token: response.credential,
              nonce: raw,
            });
            if (error) {
              onError(error.message);
            } else {
              await onSuccess();
            }
          } catch (err) {
            onError(
              err instanceof Error ? err.message : "Google sign-in failed."
            );
          } finally {
            setBusy(false);
          }
        },
      });

      const containerWidth = buttonContainerRef.current.clientWidth || 280;
      const buttonWidth = Math.max(220, Math.min(340, containerWidth));

      buttonContainerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: "filled_black",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: buttonWidth,
      });
      setRendered(true);
    };

    if (window.google?.accounts?.id) {
      initAndRender();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://accounts.google.com/gsi/client"]'
      );
      if (existing) {
        existing.addEventListener("load", initAndRender);
      } else {
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.onload = () => {
          initAndRender();
        };
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [clientId, onSuccess, onError]);

  const [inApp, setInApp] = useState(false);

  useEffect(() => {
    setInApp(isInAppBrowser());
  }, []);

  const openExternalBrowserModal = () => {
    window.dispatchEvent(new CustomEvent("zr:open-external-browser"));
  };

  const handleFallbackOAuth = async () => {
    if (isInAppBrowser()) {
      openExternalBrowserModal();
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${fallbackRedirectPath}`,
      },
    });
    if (error) onError(error.message);
  };

  if (!clientId) {
    return (
      <TactileButton
        type="button"
        onClick={handleFallbackOAuth}
        className="flex w-full items-center justify-center gap-2.5 bg-[var(--fg)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
          />
        </svg>
        <span>{label}</span>
      </TactileButton>
    );
  }

  return (
    <div className="relative w-full">
      <div
        ref={buttonContainerRef}
        className="flex min-h-[44px] w-full items-center justify-center overflow-hidden"
      />
      {inApp && (
        <button
          type="button"
          aria-label="Continue with Google"
          onClick={openExternalBrowserModal}
          className="absolute inset-0 z-10 cursor-pointer bg-transparent"
        />
      )}
      {!rendered && (
        <p className="mt-1 text-center text-[11px] uppercase tracking-wider text-[var(--muted)]">
          Loading Google Sign-In...
        </p>
      )}
      {busy && (
        <p className="mt-2 text-center text-[11px] uppercase tracking-wider text-[#D4AF37]">
          Signing you in...
        </p>
      )}
    </div>
  );
}
