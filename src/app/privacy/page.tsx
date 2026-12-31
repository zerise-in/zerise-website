"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileText, Lock, Search, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TactileButton } from "@/components/TactileButton";

interface ReceiptRecord {
  receipt_id: string;
  deleted_at: string;
  status: string;
}

export default function PrivacyPage() {
  const [receiptQuery, setReceiptQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReceiptRecord | null>(null);
  const [notFound, setNotFound] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = receiptQuery.trim().toUpperCase();
    if (!cleaned) return;

    setLoading(true);
    setResult(null);
    setNotFound(false);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tryon_deletion_logs")
        .select("receipt_id, deleted_at, status")
        .eq("receipt_id", cleaned)
        .maybeSingle();

      if (error || !data) {
        setNotFound(true);
      } else {
        setResult(data);
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-[1280px] px-3 pb-20 pt-8 sm:px-6 sm:pt-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-3xl font-light tracking-tight text-[var(--fg)] sm:text-4xl">
            Privacy Policy &amp; Guarantee
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            Your trust matters. Below is how Zérise (zerise.in) handles account information, browsing &amp; outbound shopping clicks, and our zero-retention Wear It Out photo guarantee.
          </p>
        </div>

        {/* How 60-Second Auto-Delete Works */}
        <section className="liquid-glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--fg)]">
            <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
            <span>Wear It Out: 60-Second Auto-Delete Guarantee</span>
          </div>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--muted)]">
            <li>
              <strong className="text-[var(--fg)]">1. Client-Side Preparation:</strong>{" "}
              Your photo is resized and prepared in your browser before leaving your device.
            </li>
            <li>
              <strong className="text-[var(--fg)]">2. Zero Disk or Cloud Bucket Storage:</strong>{" "}
              User try-on photos are processed strictly in temporary memory and are never written to Supabase Storage or any permanent image archive.
            </li>
            <li>
              <strong className="text-[var(--fg)]">3. Verified Deletion Receipt:</strong>{" "}
              Immediately after generating your preview, the temporary buffer is wiped and an audit receipt ID (e.g.{" "}
              <code className="font-mono text-[var(--fg)]">ZR-DEL-849201</code>) is issued with{" "}
              <strong className="text-[var(--fg)]">0 bytes retained</strong>.
            </li>
          </ul>
        </section>

        {/* Receipt Verification Lookup */}
        <section className="liquid-glass-card rounded-3xl p-6">
          <h2 className="text-lg font-light tracking-tight text-[var(--fg)]">
            Verify a Privacy Receipt
          </h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Enter any <code className="font-mono">ZR-DEL-XXXXXX</code> receipt ID to verify its permanent deletion timestamp.
          </p>

          <form onSubmit={handleLookup} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="flex min-h-[48px] flex-1 items-center rounded-full border border-[var(--border)] bg-white/80 px-4">
              <Search className="h-4 w-4 text-[var(--muted)]" />
              <input
                type="text"
                value={receiptQuery}
                onChange={(e) => setReceiptQuery(e.target.value)}
                placeholder="e.g. ZR-DEL-849201"
                className="w-full bg-transparent px-3 py-2.5 font-mono text-xs uppercase text-[var(--fg)] placeholder:normal-case placeholder:text-[var(--muted)] focus:outline-none"
              />
            </div>
            <TactileButton
              type="submit"
              disabled={loading}
              className="min-h-[48px] rounded-full bg-[#D4AF37] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#0A0A0A]"
            >
              {loading ? "Checking..." : "Verify Receipt"}
            </TactileButton>
          </form>

          {result && (
            <div className="mt-5 rounded-2xl border border-[#D4AF37] bg-white/80 p-4 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#D4AF37]">
                <CheckCircle2 className="h-4 w-4" />
                <span>STATUS: {result.status}</span>
              </div>
              <div className="mt-2.5 space-y-1 font-mono text-[11px] text-[var(--muted)]">
                <p>
                  Receipt ID:{" "}
                  <span className="text-[var(--fg)]">{result.receipt_id}</span>
                </p>
                <p>
                  Deletion Timestamp (IST):{" "}
                  <span className="text-[var(--fg)]">
                    {new Date(result.deleted_at).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    })}
                  </span>
                </p>
                <p>
                  Storage Retention:{" "}
                  <span className="text-[var(--fg)]">0 bytes retained</span>
                </p>
              </div>
            </div>
          )}

          {notFound && (
            <p className="mt-4 text-xs text-[var(--muted)]">
              No deletion log found for{" "}
              <span className="font-mono text-[var(--fg)]">
                {receiptQuery.trim().toUpperCase()}
              </span>
              . Please double-check the receipt ID.
            </p>
          )}
        </section>

        {/* Full Website Privacy Policy */}
        <section className="liquid-glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--fg)]">
            <Lock className="h-4 w-4 text-[#D4AF37]" />
            <span>Website Data &amp; Privacy Policy</span>
          </div>
          <div className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--muted)]">
            <p>
              <strong className="text-[var(--fg)]">1. Account &amp; Sign-In Data:</strong>{" "}
              When you sign in via Google OAuth or Email OTP, we store only your email address, unique referral code, daily Wear It Out credit balance, and verified purchase/referral counts to power your account experience. We never sell or rent personal data to third parties.
            </p>
            <p>
              <strong className="text-[var(--fg)]">2. Local Storage &amp; Essential Cookies:</strong>{" "}
              We use essential browser cookies for authentication sessions and lightweight local storage keys (such as guest daily try-on counters and referral attribution codes). No invasive ad-tracking pixels are used.
            </p>
            <p>
              <strong className="text-[var(--fg)]">3. Outbound Shopping &amp; Click Analytics:</strong>{" "}
              When you tap Curated Picks, Live Fashion Sales, or Complete the Fit links, we record anonymous product/banner click counts to keep popular drops stocked and detect broken links. Once redirected to partner platforms (such as Myntra or Meesho via Wishlink), their respective privacy policies apply.
            </p>
            <p>
              <strong className="text-[var(--fg)]">4. WhatsApp Direct Orders:</strong>{" "}
              If you choose to order a Zérise brand product via WhatsApp, your order message and delivery details are handled directly through WhatsApp for order fulfillment and customer support.
            </p>
            <p>
              <strong className="text-[var(--fg)]">5. Data Deletion &amp; Contact:</strong>{" "}
              You may request deletion of your account profile or ask any privacy question anytime by emailing{" "}
              <a
                href="mailto:zerise.in@gmail.com"
                className="font-medium text-[var(--fg)] underline underline-offset-4"
              >
                zerise.in@gmail.com
              </a>
              .
            </p>
          </div>
        </section>

        {/* Terms Summary & Link to Full Terms */}
        <section id="terms" className="liquid-glass-card scroll-mt-24 rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--fg)]">
              <FileText className="h-4 w-4 text-[#D4AF37]" />
              <span>Terms of Service &amp; Purchasing Overview</span>
            </div>
            <Link
              href="/terms"
              className="text-xs font-semibold text-[#D4AF37] underline underline-offset-4"
            >
              Read Full Terms →
            </Link>
          </div>
          <div className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--muted)]">
            <p>
              <strong className="text-[var(--fg)]">Curated Picks &amp; Affiliate Links:</strong>{" "}
              Curated items redirect to third-party merchants (Myntra or Meesho). Final pricing, availability, payment processing, delivery, and returns are governed by the respective merchant.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Direct Brand Drops:</strong>{" "}
              Zérise studio items are ordered directly via WhatsApp confirmation, where sizing, stock, payment, and dispatch are confirmed before shipping.
            </p>
            <p>
              <strong className="text-[var(--fg)]">AI Virtual Try-On Disclaimer:</strong>{" "}
              Wear It Out previews are AI-generated visual approximations for styling inspiration only; actual garment color, fabric drape, and fit may vary slightly.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
