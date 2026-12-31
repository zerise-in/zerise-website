import React from "react";
import Link from "next/link";
import { AlertTriangle, FileText, ShoppingBag, Sparkles } from "lucide-react";

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-[1280px] px-3 pb-20 pt-8 sm:px-6 sm:pt-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-3xl font-light tracking-tight text-[var(--fg)] sm:text-4xl">
            Terms of Service &amp; Disclaimers
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            By browsing, using the Wear It Out virtual studio, or purchasing through Zérise (zerise.in), you agree to the terms, purchasing guidelines, and disclaimers below.
          </p>
        </div>

        {/* 1. Curated Picks & Third-Party Purchases */}
        <section className="liquid-glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--fg)]">
            <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
            <span>1. Purchasing, Curated Picks &amp; Brand Drops</span>
          </div>
          <div className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--muted)]">
            <p>
              <strong className="text-[var(--fg)]">Curated Picks (Affiliate Partner Stores):</strong>{" "}
              Items labeled Myntra or Meesho (including Live Fashion Sales and partner items inside Complete the Fit bundles) are third-party products curated by Zérise. When you tap Buy It or Shop Full Sale, you are redirected to the partner merchant&rsquo;s platform (often via Wishlink). Zérise does not process payments, ship, or handle returns for partner items — final checkout price, stock availability, delivery timelines, and return/refund policies are governed solely by that merchant.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Direct Zérise Brand Drops:</strong>{" "}
              Products listed directly under the Zérise brand are ordered via WhatsApp confirmation. Once you submit an order inquiry on WhatsApp, our team confirms size availability, total payable amount, shipping timeline, and payment instructions before dispatch.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Pricing &amp; Availability Accuracy:</strong>{" "}
              Prices, discounts, and stock status shown on Zérise are updated regularly, including automated link checks, but may change on partner platforms without prior notice. Always verify the final payable price on the merchant checkout page before completing payment.
            </p>
          </div>
        </section>

        {/* 2. Wear It Out AI Disclaimer */}
        <section className="liquid-glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--fg)]">
            <Sparkles className="h-4 w-4 text-[#D4AF37]" />
            <span>2. Wear It Out AI Studio &amp; Visual Disclaimer</span>
          </div>
          <div className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--muted)]">
            <p>
              <strong className="text-[var(--fg)]">Visual Approximation Only:</strong>{" "}
              Wear It Out uses AI virtual try-on technology to help you visualize outfits before buying. Generated previews are artistic approximations — actual garment color under natural lighting, fabric texture, print scale, and body fit may differ from the digital preview.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Acceptable Photo Use:</strong>{" "}
              You must only upload photos of yourself or photos you have full permission to use. Uploading unlawful, abusive, or non-consensual imagery is strictly prohibited. All uploaded photos are processed in temporary memory and automatically deleted within 60 seconds (see our{" "}
              <Link
                href="/privacy"
                className="font-medium text-[var(--fg)] underline underline-offset-4"
              >
                Privacy Policy &amp; Guarantee
              </Link>
              ).
            </p>
          </div>
        </section>

        {/* 3. Accounts, Credits & Referrals */}
        <section className="liquid-glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--fg)]">
            <FileText className="h-4 w-4 text-[#D4AF37]" />
            <span>3. Accounts, Daily Credits &amp; Referral Program</span>
          </div>
          <div className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--muted)]">
            <p>
              <strong className="text-[var(--fg)]">Daily Credits:</strong>{" "}
              Guest visitors receive 2 free Wear It Out tries per day. Signed-in users receive 10 free tries daily (resetting at midnight IST). Unused daily tries do not roll over.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Referral Rewards:</strong>{" "}
              Eligible users may claim a friend&rsquo;s referral code once to unlock +5 bonus credits. Automated bots, fake accounts, or spam referrals are prohibited and may result in credit revocation or account suspension.
            </p>
          </div>
        </section>

        {/* 4. Disclaimers & Liability */}
        <section className="liquid-glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--fg)]">
            <AlertTriangle className="h-4 w-4 text-[#D4AF37]" />
            <span>4. Disclaimers, Trademarks &amp; Limitation of Liability</span>
          </div>
          <div className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--muted)]">
            <p>
              <strong className="text-[var(--fg)]">Affiliate Disclosure:</strong>{" "}
              Zérise participates in affiliate curation programs and may earn a small commission when you purchase through partner links at no extra cost to you.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Third-Party Trademarks:</strong>{" "}
              Brand names such as Myntra, Meesho, and Wishlink belong to their respective owners and are referenced solely to identify where curated items are sold.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Service Availability &amp; Liability:</strong>{" "}
              Zérise is provided &ldquo;as is&rdquo; without warranties of uninterrupted availability. To the fullest extent permitted by law, Zérise is not liable for indirect damages, merchant fulfillment delays, or third-party product defects. For support or questions, contact{" "}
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
      </div>
    </main>
  );
}
