"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TactileButton } from "@/components/TactileButton";
import { isSoundMuted, setSoundMuted } from "@/lib/sound";

interface Profile {
  id: string;
  email: string | null;
  role: string;
  referral_code: string;
  referral_count: number;
  verified_purchases: number;
  daily_tries_used: number;
  daily_limit: number;
  bonus_tries: number;
}

interface DeletionLog {
  receipt_id: string;
  deleted_at: string;
  status: string;
}

export default function AccountPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [emailInput, setEmailInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [receipts, setReceipts] = useState<DeletionLog[]>([]);
  const [copiedRef, setCopiedRef] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setMuted(isSoundMuted());
  }, []);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setProfile(null);
        setReceipts([]);
        return;
      }

      const { data: prof } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (prof) setProfile(prof as Profile);

      const { data: logs } = await supabase
        .from("tryon_deletion_logs")
        .select("receipt_id, deleted_at, status")
        .eq("user_id", user.id)
        .order("deleted_at", { ascending: false })
        .limit(15);

      if (logs) setReceipts(logs as DeletionLog[]);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  const handleGoogleSignIn = async () => {
    setAuthMessage(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/account`,
      },
    });
    if (error) setAuthMessage(error.message);
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMessage(null);
    const referredBy = localStorage.getItem("zerise_ref") || undefined;
    const { error } = await supabase.auth.signInWithOtp({
      email: emailInput.trim(),
      options: {
        data: referredBy ? { referred_by: referredBy } : undefined,
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
      },
    });
    if (error) {
      setAuthMessage(error.message);
    } else {
      setOtpSent(true);
      setAuthMessage("Check your email for the 6-digit login code or magic link.");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMessage(null);
    const { error } = await supabase.auth.verifyOtp({
      email: emailInput.trim(),
      token: otpCode.trim(),
      type: "email",
    });
    if (error) {
      setAuthMessage(error.message);
    } else {
      await loadAccount();
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setReceipts([]);
  };

  const handleCopyReferral = async () => {
    if (!profile) return;
    const url = `${window.location.origin}/?ref=${profile.referral_code}`;
    await navigator.clipboard.writeText(url);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1600);
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-20">
        <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
          Loading Account...
        </p>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-16 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
          Customer Hub
        </p>
        <h1 className="mt-3 text-3xl font-light tracking-tight text-[var(--fg)]">
          Sign in to Zérise
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
          Unlock 10 daily Virtual Try-On credits, your unique referral link, and your verified privacy receipts.
        </p>

        <div className="theme-transition mt-8 border border-[var(--border)] bg-[var(--surface)] p-6">
          <TactileButton
            type="button"
            onClick={handleGoogleSignIn}
            className="flex w-full items-center justify-center gap-2 bg-[var(--fg)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
          >
            <span>Continue with Google</span>
          </TactileButton>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--border)]" />
            <span className="text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
              or Email OTP
            </span>
            <span className="h-px flex-1 bg-[var(--border)]" />
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div className="flex items-center border border-[var(--border)] bg-[var(--bg)] px-3">
                <Mail className="h-4 w-4 text-[var(--muted)]" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
                />
              </div>
              <TactileButton
                type="submit"
                className="w-full border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)] hover:border-[#D4AF37]"
              >
                Send Login Code
              </TactileButton>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <input
                type="text"
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="Enter 6-digit code"
                className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-center font-mono text-sm tracking-[0.25em] text-[var(--fg)] focus:outline-none"
              />
              <TactileButton
                type="submit"
                className="w-full bg-[var(--fg)] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
              >
                Verify &amp; Sign In
              </TactileButton>
            </form>
          )}

          {authMessage && (
            <p className="mt-4 text-xs text-[var(--muted)]">{authMessage}</p>
          )}
        </div>
      </main>
    );
  }

  const totalDailyAllowance = profile.daily_limit + profile.bonus_tries;
  const remainingToday = Math.max(0, totalDailyAllowance - profile.daily_tries_used);
  const referralProgress = Math.min(5, profile.referral_count % 5);
  const purchaseProgress = Math.min(2, profile.verified_purchases);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
            Customer Hub
          </p>
          <h1 className="mt-1 text-2xl font-light tracking-tight text-[var(--fg)]">
            {profile.email}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          {profile.role === "admin" && (
            <Link href="/zr-studio-vault">
              <TactileButton
                type="button"
                className="border border-[#D4AF37] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]"
              >
                Admin Vault
              </TactileButton>
            </Link>
          )}
          <TactileButton
            type="button"
            onClick={toggleSound}
            aria-label="Toggle tactile click sound"
            className="flex items-center gap-1.5 border border-[var(--border)] px-3 py-2 text-[11px] uppercase tracking-wider text-[var(--fg)]"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span>{muted ? "Muted" : "Sound On"}</span>
          </TactileButton>
          <TactileButton
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1.5 border border-[var(--border)] px-3 py-2 text-[11px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--fg)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </TactileButton>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Daily Try-On Credits Panel */}
        <section className="theme-transition border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
              Virtual Try-On Credits
            </span>
            <Sparkles className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="mt-4 text-3xl font-light text-[var(--fg)]">
            {remainingToday}{" "}
            <span className="text-sm text-[var(--muted)]">
              / {totalDailyAllowance} left today
            </span>
          </p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Used today: {profile.daily_tries_used} • Resets daily at midnight IST.
          </p>
        </section>

        {/* Referral & VIP Unlock Hub */}
        <section className="theme-transition border border-[var(--border)] bg-[var(--surface)] p-6">
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            Referral &amp; VIP Unlock Hub
          </span>
          <div className="mt-3 flex items-center justify-between border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
            <code className="truncate font-mono text-xs text-[var(--fg)]">
              zerise.in/?ref={profile.referral_code}
            </code>
            <TactileButton
              type="button"
              onClick={handleCopyReferral}
              className="ml-2 flex items-center gap-1 text-[11px] font-medium text-[#D4AF37]"
            >
              {copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedRef ? "Copied" : "Copy"}</span>
            </TactileButton>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div>
              <div className="mb-1 flex justify-between text-[var(--muted)]">
                <span>Friends Joined (+5 bonus tries per 5)</span>
                <span className="text-[var(--fg)]">{referralProgress} / 5</span>
              </div>
              <div className="h-1.5 w-full bg-[var(--border)]">
                <div
                  className="h-full bg-[#D4AF37]"
                  style={{ width: `${(referralProgress / 5) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[var(--muted)]">
                <span>Verified Purchases (VIP Unlock)</span>
                <span className="text-[var(--fg)]">{purchaseProgress} / 2</span>
              </div>
              <div className="h-1.5 w-full bg-[var(--border)]">
                <div
                  className="h-full bg-[#D4AF37]"
                  style={{ width: `${(purchaseProgress / 2) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Past Privacy Receipts Log */}
      <section className="theme-transition mt-8 border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="text-sm font-medium text-[var(--fg)]">
              Your Verified Privacy Receipts
            </h2>
          </div>
          <Link
            href="/privacy"
            className="text-[11px] uppercase tracking-wider text-[var(--muted)] underline underline-offset-4 hover:text-[var(--fg)]"
          >
            Verify Any ID
          </Link>
        </div>

        {receipts.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">
            No try-on sessions yet. Every Virtual Try-On issues a permanent zero-retention receipt here.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)] text-xs">
            {receipts.map((r) => (
              <div
                key={r.receipt_id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <span className="font-mono font-medium text-[var(--fg)]">
                  {r.receipt_id}
                </span>
                <span className="text-[11px] text-[#D4AF37]">{r.status}</span>
                <span className="text-[11px] text-[var(--muted)]">
                  {new Date(r.deleted_at).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
