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
        className="flex w-full items-center justify-center gap-2 bg-[var(--fg)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
      >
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
