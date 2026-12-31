"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Gift, Sparkles, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TactileButton } from "./TactileButton";
import { BrandLoader } from "./Preloader";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface ReferralProfile {
  id: string;
  email: string;
  referral_code: string;
  daily_tries_used: number;
  daily_limit: number;
  bonus_credits: number;
  referral_count: number;
}

export function ReferralsHub() {
  const supabase = useMemo(() => createClient(), []);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ReferralProfile | null>(null);
  const [copied, setCopied] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setProfile(null);
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select(
          "id, email, referral_code, daily_tries_used, daily_limit, bonus_credits, referral_count"
        )
        .eq("id", user.id)
        .single();
      if (data) setProfile(data as ReferralProfile);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleCopy = async () => {
    if (!profile) return;
    const url = `https://zerise.vercel.app/?ref=${profile.referral_code}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (loading) return <BrandLoader />;

  const dailyRemaining = profile
    ? Math.max(0, (profile.daily_limit || 10) - (profile.daily_tries_used || 0))
    : 0;
  const bonusTotal = profile?.bonus_credits || 0;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-20 pt-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Store</span>
        </Link>
        <Link
          href="/wear-it-out"
          className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF37] underline underline-offset-4"
        >
          Wear It Out →
        </Link>
      </div>

      <section className="liquid-glass-card rounded-3xl p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
          <Gift className="h-3 w-3" />
          <span>Free Try-On Credits</span>
        </span>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
          Get Free Try-On Credits
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          Invite a friend to Zérise and both of you earn bonus Wear It Out
          credits automatically.
        </p>

        {profile ? (
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-black/10 bg-white/75 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Daily Credits Left
                </p>
                <p className="font-price mt-1.5 text-2xl font-bold text-[var(--fg)]">
                  {dailyRemaining}
                </p>
              </div>
              <div className="rounded-2xl border border-black/10 bg-white/75 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Bonus Credits
                </p>
                <p className="font-price mt-1.5 text-2xl font-bold text-[#D4AF37]">
                  +{bonusTotal}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)]">
                Your Referral Code:{" "}
                <span className="font-mono text-[#D4AF37]">
                  {profile.referral_code}
                </span>
              </p>
              <div className="flex min-h-[48px] items-center justify-between rounded-2xl border border-black/10 bg-white/85 px-4 py-2">
                <code className="truncate font-mono text-xs text-[var(--fg)]">
                  https://zerise.vercel.app/?ref={profile.referral_code}
                </code>
                <TactileButton
                  type="button"
                  onClick={handleCopy}
                  className="ml-3 flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 text-[11px] font-bold uppercase tracking-[0.14em] text-white"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#D4AF37]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? "Copied" : "Copy Link"}</span>
                </TactileButton>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-black/10 bg-white/75 p-5">
            <p className="mb-3 text-sm font-semibold text-[var(--fg)]">
              Sign in to unlock your referral link &amp; 10 daily Try-On Credits
            </p>
            <GoogleSignInButton
              onSuccess={loadProfile}
              onError={(msg) => setAuthError(msg)}
              fallbackRedirectPath="/referrals"
              label="Continue with Google"
            />
            {authError && (
              <p className="mt-2 text-xs text-red-500">{authError}</p>
            )}
            <Link
              href="/account"
              className="mt-3 block text-center text-xs font-medium text-[var(--muted)] underline underline-offset-4 hover:text-[var(--fg)]"
            >
              Or sign in with email code
            </Link>
          </div>
        )}
      </section>

      {/* 3-Step Explanation */}
      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          {
            step: "01",
            title: "Invite a friend",
            desc: "Copy your unique Zérise referral link and share it on WhatsApp or Instagram.",
            icon: UserPlus,
          },
          {
            step: "02",
            title: "Friend signs in",
            desc: "Your friend joins Zérise using your link and claims your referral code.",
            icon: Gift,
          },
          {
            step: "03",
            title: "Earn Bonus Credits",
            desc: "Both of you receive bonus Wear It Out virtual try-on credits.",
            icon: Sparkles,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              className="liquid-glass-card rounded-2xl p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold text-[#D4AF37]">
                  STEP {item.step}
                </span>
                <Icon className="h-4 w-4 text-[var(--muted)]" />
              </div>
              <h2 className="mt-2 text-sm font-bold text-[var(--fg)]">
                {item.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                {item.desc}
              </p>
            </div>
          );
        })}
      </section>
    </main>
  );
}
