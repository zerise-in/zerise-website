"use client";

import React, { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { createClient } from "@/lib/supabase/client";
import { TactileButton } from "./TactileButton";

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

export function GoogleSignInButton({
  onSuccess,
  onError,
  fallbackRedirectPath,
  label = "Continue with Google",
}: GoogleSignInButtonProps) {
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (typeof window !== "undefined" && window.google?.accounts?.id) {
      setScriptLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!clientId || !scriptLoaded || !window.google || !buttonContainerRef.current) {
      return;
    }

    const supabase = createClient();
    window.google.accounts.id.initialize({
      client_id: clientId,
      use_fedcm_for_prompt: true,
      callback: async (response: GoogleCredentialResponse) => {
        setBusy(true);
        try {
          const { error } = await supabase.auth.signInWithIdToken({
            provider: "google",
            token: response.credential,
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

    buttonContainerRef.current.innerHTML = "";
    window.google.accounts.id.renderButton(buttonContainerRef.current, {
      theme: "filled_black",
      size: "large",
      text: "continue_with",
      shape: "rectangular",
      width: 340,
    });
  }, [clientId, scriptLoaded, onSuccess, onError]);

  const handleFallbackOAuth = async () => {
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
    <div className="w-full">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
        onReady={() => setScriptLoaded(true)}
      />
      <div
        ref={buttonContainerRef}
        className="flex min-h-[44px] w-full items-center justify-center overflow-hidden"
      />
      {busy && (
        <p className="mt-2 text-center text-[11px] uppercase tracking-wider text-[#D4AF37]">
          Signing you in...
        </p>
      )}
    </div>
  );
}
