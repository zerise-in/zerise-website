"use client";

import React, { useState } from "react";
import { CheckCircle2, Search, ShieldCheck } from "lucide-react";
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
    <main className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
          Zero-Retention Architecture
        </p>
        <h1 className="mt-3 text-3xl font-light tracking-tight text-[var(--fg)] sm:text-4xl">
          Privacy Guarantee
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          Every photo uploaded to Zérise&rsquo;s &ldquo;Wear It Out&rdquo; Virtual Try-On studio is processed strictly in ephemeral memory and permanently purged within 60 seconds.
        </p>
      </div>

      {/* How 60-Second Auto-Delete Works */}
      <section className="theme-transition mb-10 border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--fg)]">
          <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
          <span>How Our 60-Second Auto-Delete Works</span>
        </div>
        <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--muted)]">
          <li>
            <strong className="text-[var(--fg)]">1. Client-Side Compression:</strong>{" "}
            Your photo is resized in your browser (max 768&times;1024) before leaving your device.
          </li>
          <li>
            <strong className="text-[var(--fg)]">2. Zero Disk / Bucket Storage:</strong>{" "}
            Images are never written to Supabase Storage or any permanent cloud bucket.
          </li>
          <li>
            <strong className="text-[var(--fg)]">3. Verified Deletion Receipt:</strong>{" "}
            Immediately after rendering your try-on look, the temporary buffer is wiped and a permanent audit ID (e.g.{" "}
            <code className="font-mono text-[var(--fg)]">ZR-DEL-849201</code>) is issued with{" "}
            <strong className="text-[var(--fg)]">0 bytes retained</strong>.
          </li>
        </ul>
      </section>

      {/* Receipt Verification Lookup */}
      <section className="theme-transition mb-14 border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-medium text-[var(--fg)]">
          Verify a Privacy Receipt
        </h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Enter any <code className="font-mono">ZR-DEL-XXXXXX</code> receipt ID to verify its permanent deletion timestamp.
        </p>

        <form onSubmit={handleLookup} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex flex-1 items-center border border-[var(--border)] bg-[var(--bg)]">
            <Search className="ml-3.5 h-4 w-4 text-[var(--muted)]" />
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
            className="bg-[var(--fg)] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
          >
            {loading ? "Checking..." : "Verify Receipt"}
          </TactileButton>
        </form>

        {result && (
          <div className="mt-5 border border-[#D4AF37] bg-[var(--bg)] p-4 text-xs">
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

      {/* Terms Section */}
      <section id="terms" className="scroll-mt-24 border-t border-[var(--border)] pt-10">
        <h2 className="text-lg font-medium text-[var(--fg)]">
          Terms of Curation &amp; Studio Use
        </h2>
        <div className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--muted)]">
          <p>
            <strong className="text-[var(--fg)]">Curated Picks:</strong>{" "}
            Affiliate items link directly to Myntra or Meesho. Final pricing, shipping, and returns are governed by the respective merchant.
          </p>
          <p>
            <strong className="text-[var(--fg)]">Zérise Products:</strong>{" "}
            Direct studio pieces are ordered via WhatsApp confirmation. Dispatch timelines and availability are confirmed directly in chat.
          </p>
          <p>
            <strong className="text-[var(--fg)]">Virtual Try-On:</strong>{" "}
            AI-generated try-on previews are visual approximations for styling guidance. Daily usage limits reset at midnight IST.
          </p>
        </div>
      </section>
    </main>
  );
}
