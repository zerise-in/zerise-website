"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Gift,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TactileButton } from "@/components/TactileButton";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { isSoundMuted, setSoundMuted } from "@/lib/sound";

interface Profile {
  id: string;
  email: string | null;
  role: string;
  referral_code: string;
  referred_by: string | null;
  referral_claimed: boolean;
  referral_count: number;
  verified_purchases: number;
  daily_tries_used: number;
  daily_limit: number;
  bonus_credits: number;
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

  // New-User Referral Popup State
  const [refModalOpen, setRefModalOpen] = useState(false);
  const [refInput, setRefInput] = useState("");
  const [refClaiming, setRefClaiming] = useState(false);
  const [refError, setRefError] = useState<string | null>(null);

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

      if (prof) {
        const p = prof as Profile;
        setProfile(p);

        // Show "Have a Referral Code?" modal for new users who haven't claimed yet
        const skipped = sessionStorage.getItem("zerise_ref_skipped") === "1";
        if (!p.referral_claimed && !skipped) {
          const savedRef = localStorage.getItem("zerise_ref") || "";
          setRefInput(savedRef);
          setRefModalOpen(true);
        }
      }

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

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMessage(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: emailInput.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
      },
    });
    if (error) {
      setAuthMessage(error.message);
    } else {
      setOtpSent(true);
      setAuthMessage(
        "Check your email for the 6-digit login code or click the sign-in link."
      );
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

  const handleClaimReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = refInput.trim().toUpperCase();
    if (!code) return;
    setRefClaiming(true);
    setRefError(null);

    try {
      const { data, error } = await supabase.rpc("claim_referral_code", {
        p_code: code,
      });
      if (error) {
        setRefError(error.message);
      } else if (data && !data.success) {
        setRefError(data.error || "Invalid referral code.");
      } else {
        localStorage.removeItem("zerise_ref");
        setRefModalOpen(false);
        await loadAccount();
      }
    } catch {
      setRefError("Could not claim referral code. Try again.");
    } finally {
      setRefClaiming(false);
    }
  };

  const handleSkipReferral = () => {
    sessionStorage.setItem("zerise_ref_skipped", "1");
    setRefModalOpen(false);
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
      <main className="mx-auto w-full max-w-md px-4 py-14 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
          Customer Hub
        </p>
        <h1 className="mt-2 text-3xl font-light tracking-tight text-[var(--fg)]">
          Sign in to Zérise
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
          Unlock 10 daily Virtual Try-On credits, claim +5 bonus credits with a friend&rsquo;s referral code, and view your verified privacy receipts.
        </p>

        <div className="liquid-glass mt-7 rounded-3xl p-6">
          <GoogleSignInButton
            fallbackRedirectPath="/account"
            onSuccess={loadAccount}
            onError={(msg) => setAuthMessage(msg)}
          />

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--border)]" />
            <span className="text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
              or Email OTP
            </span>
            <span className="h-px flex-1 bg-[var(--border)]" />
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div className="flex min-h-[46px] items-center rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3.5">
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
                className="min-h-[46px] w-full rounded-full border border-[var(--border)] bg-[var(--bg)]/70 px-4 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)] hover:border-[#D4AF37]"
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
                className="min-h-[46px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 py-2.5 text-center font-mono text-sm tracking-[0.25em] text-[var(--fg)] focus:outline-none"
              />
              <TactileButton
                type="submit"
                className="min-h-[46px] w-full rounded-full bg-[var(--fg)] px-4 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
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

  const bonusTotal = (profile.bonus_credits || 0) + (profile.bonus_tries || 0);
  const dailyRemaining = Math.max(
    0,
    (profile.daily_limit || 10) + bonusTotal - (profile.daily_tries_used || 0)
  );
  const referralProgress = Math.min(5, profile.referral_count % 5);
  const purchaseProgress = Math.min(2, profile.verified_purchases);

  return (
    <main className="mx-auto w-full max-w-4xl px-3 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
            Customer Hub
          </p>
          <h1 className="mt-1 text-xl font-light tracking-tight text-[var(--fg)] sm:text-2xl">
            {profile.email}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {profile.role === "admin" && (
            <Link href="/zr-studio-vault">
              <TactileButton
                type="button"
                className="min-h-[44px] rounded-full border border-[#D4AF37] px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]"
              >
                Admin Vault
              </TactileButton>
            </Link>
          )}
          <TactileButton
            type="button"
            onClick={toggleSound}
            aria-label="Toggle tactile click sound"
            className="liquid-glass flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[11px] uppercase tracking-wider text-[var(--fg)]"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
            <span>{muted ? "Muted" : "Sound"}</span>
          </TactileButton>
          <TactileButton
            type="button"
            onClick={handleSignOut}
            className="liquid-glass flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[11px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--fg)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </TactileButton>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Daily Try-On Credits Panel */}
        <section className="liquid-glass rounded-3xl p-6">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
              Wear It Out Credits
            </span>
            <Sparkles className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="mt-4 text-3xl font-light text-[var(--fg)]">
            {dailyRemaining}{" "}
            <span className="text-sm text-[var(--muted)]">
              left today ({profile.daily_tries_used}/{profile.daily_limit || 10} used)
            </span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
            <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-0.5 font-medium text-[#D4AF37]">
              +{bonusTotal} Bonus Credits
            </span>
            <span>Resets daily at midnight IST</span>
          </div>

          {!profile.referral_claimed && (
            <TactileButton
              type="button"
              onClick={() => setRefModalOpen(true)}
              className="mt-4 flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#D4AF37] underline underline-offset-4"
            >
              <Gift className="h-3.5 w-3.5" />
              <span>Have a Referral Code? Claim +5 Credits</span>
            </TactileButton>
          )}
        </section>

        {/* Referral & VIP Unlock Hub */}
        <section className="liquid-glass rounded-3xl p-6">
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            Your Referral Link
          </span>
          <div className="mt-3 flex min-h-[46px] items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3.5 py-2">
            <code className="truncate font-mono text-xs text-[var(--fg)]">
              zerise.in/?ref={profile.referral_code}
            </code>
            <TactileButton
              type="button"
              onClick={handleCopyReferral}
              className="ml-2 flex min-h-[36px] items-center gap-1 text-[11px] font-semibold text-[#D4AF37]"
            >
              {copiedRef ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedRef ? "Copied" : "Copy"}</span>
            </TactileButton>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div>
              <div className="mb-1 flex justify-between text-[var(--muted)]">
                <span>Friends Joined</span>
                <span className="text-[var(--fg)]">{referralProgress} / 5</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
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
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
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
      <section className="liquid-glass mt-6 rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="text-sm font-medium text-[var(--fg)]">
              Verified Privacy Receipts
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

      {/* NEW USER REFERRAL CODE POPUP */}
      <AnimatePresence>
        {refModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 30, scale: 0.97, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 30, scale: 0.97, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="liquid-glass pb-safe w-full max-w-md rounded-3xl p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-[#D4AF37]">
                  <Gift className="h-5 w-5" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.24em]">
                    Welcome Bonus
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSkipReferral}
                  aria-label="Close referral modal"
                  className="flex h-[44px] w-[44px] items-center justify-center text-[var(--muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h2 className="mt-2 text-xl font-light tracking-tight text-[var(--fg)]">
                Have a Referral Code?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                Enter a friend&rsquo;s Zérise code to claim{" "}
                <strong className="text-[#D4AF37]">
                  +5 bonus Wear It Out credits
                </strong>{" "}
                right now.
              </p>

              <form onSubmit={handleClaimReferral} className="mt-5 space-y-3">
                <input
                  type="text"
                  value={refInput}
                  onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                  placeholder="e.g. ZR-9K42"
                  className="min-h-[48px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/70 px-4 text-center font-mono text-sm uppercase tracking-[0.2em] text-[var(--fg)] focus:border-[#D4AF37] focus:outline-none"
                />

                {refError && (
                  <p className="text-center text-xs text-[#D4AF37]">{refError}</p>
                )}

                <TactileButton
                  type="submit"
                  disabled={refClaiming || !refInput.trim()}
                  className="min-h-[48px] w-full rounded-full bg-[var(--fg)] text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
                >
                  {refClaiming ? "Claiming..." : "Claim +5 Credits"}
                </TactileButton>

                <button
                  type="button"
                  onClick={handleSkipReferral}
                  className="min-h-[44px] w-full text-center text-xs uppercase tracking-[0.18em] text-[var(--muted)] hover:text-[var(--fg)]"
                >
                  Skip for now
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
