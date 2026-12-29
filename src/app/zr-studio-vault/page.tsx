"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Lock,
  LogOut,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Product, ProductType, AffiliatePlatform, SiteSettings } from "@/types/product";
import { TactileButton } from "@/components/TactileButton";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";

const ADMIN_EMAILS = ["shanmaxshaji@gmail.com", "zerise.in@gmail.com"];
const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Free Size"];

interface ProfileRow {
  id: string;
  email: string | null;
  referral_code: string;
  referral_count: number;
  verified_purchases: number;
  daily_tries_used: number;
  last_login_date: string;
}

type AdminTab = "analytics" | "products" | "settings";

function getNextBrandCode(products: Product[]): string {
  let maxNum = 0;
  for (const p of products) {
    const m = p.product_code.match(/^ZR-(\d+)$/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `ZR-${String(maxNum + 1).padStart(3, "0")}`;
}

export default function AdminVaultPage() {
  const supabase = createClient();

  const [authLoading, setAuthLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({
    id: 1,
    whatsapp_number: "919188631390",
    global_daily_tryon_cap: 100,
    global_tryons_today: 0,
    is_tryon_enabled: true,
  });

  // Product Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productType, setProductType] = useState<ProductType>("affiliate");
  const [platform, setPlatform] = useState<AffiliatePlatform>("myntra");
  const [productCode, setProductCode] = useState("ZR-001");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [discountedPrice, setDiscountedPrice] = useState("");
  const [affiliateUrl, setAffiliateUrl] = useState("");
  const [sizes, setSizes] = useState<string[]>(["S", "M", "L", "XL"]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [manualImageText, setManualImageText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractMsg, setExtractMsg] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productMsg, setProductMsg] = useState<string | null>(null);

  // Catalog Search & Filter
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogFilter, setCatalogFilter] = useState<"all" | ProductType>("all");

  // Settings Save State
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  const isAdmin =
    userEmail !== null && ADMIN_EMAILS.includes(userEmail.toLowerCase());

  const loadAllData = useCallback(async () => {
    const [{ data: prods }, { data: profs }, { data: site }] = await Promise.all([
      supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select(
          "id, email, referral_code, referral_count, verified_purchases, daily_tries_used, last_login_date"
        )
        .order("referral_count", { ascending: false }),
      supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    ]);

    if (prods) {
      const list = prods as Product[];
      setProducts(list);
      if (!editingId) {
        setProductCode(getNextBrandCode(list));
      }
    }
    if (profs) setProfiles(profs as ProfileRow[]);
    if (site) setSettings(site as SiteSettings);
  }, [supabase, editingId]);

  useEffect(() => {
    (async () => {
      setAuthLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const email = user?.email ?? null;
      setUserEmail(email);
      if (email && ADMIN_EMAILS.includes(email.toLowerCase())) {
        await loadAllData();
      }
      setAuthLoading(false);
    })();
  }, [supabase, loadAllData]);

  // Auth Handlers
  const handleAdminGoogleLogin = async () => {
    setAuthMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/zr-studio-vault`,
      },
    });
    if (error) setAuthMsg(error.message);
  };

  const handleSendAdminOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    const cleaned = loginEmail.trim().toLowerCase();
    if (!ADMIN_EMAILS.includes(cleaned)) {
      setAuthMsg("This email is not authorized for /zr-studio-vault.");
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: cleaned,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/zr-studio-vault`,
      },
    });
    if (error) {
      setAuthMsg(error.message);
    } else {
      setOtpSent(true);
      setAuthMsg("Login code sent to your admin email.");
    }
  };

  const handleVerifyAdminOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    const { error } = await supabase.auth.verifyOtp({
      email: loginEmail.trim().toLowerCase(),
      token: otpCode.trim(),
      type: "email",
    });
    if (error) {
      setAuthMsg(error.message);
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUserEmail(user?.email ?? null);
      if (user?.email && ADMIN_EMAILS.includes(user.email.toLowerCase())) {
        await loadAllData();
      }
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUserEmail(null);
  };

  // URL Image Extractor
  const handleExtractFromUrl = async () => {
    if (!affiliateUrl.trim()) return;
    setExtracting(true);
    setExtractMsg(null);
    try {
      const res = await fetch("/api/extract-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: affiliateUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExtractMsg(data.error || "Extraction failed.");
      } else {
        if (data.title && !title) setTitle(data.title);
        if (data.description && !description) setDescription(data.description);
        if (Array.isArray(data.image_urls) && data.image_urls.length > 0) {
          setImageUrls((prev) =>
            Array.from(new Set([...prev, ...data.image_urls]))
          );
          setExtractMsg(`Extracted ${data.image_urls.length} image(s).`);
        } else {
          setExtractMsg(
            data.message ||
              "No images auto-detected. Paste direct image URLs below."
          );
        }
      }
    } catch {
      setExtractMsg("Network error. Paste direct image URLs below.");
    } finally {
      setExtracting(false);
    }
  };

  const handleAddManualImages = () => {
    const lines = manualImageText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^https?:\/\//i.test(l));
    if (lines.length === 0) return;
    setImageUrls((prev) => Array.from(new Set([...prev, ...lines])));
    setManualImageText("");
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const next = [...imageUrls];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setImageUrls(next);
  };

  const removeImage = (idx: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleSize = (s: string) => {
    setSizes((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const resetForm = (nextList = products) => {
    setEditingId(null);
    setProductCode(getNextBrandCode(nextList));
    setTitle("");
    setDescription("");
    setOriginalPrice("");
    setDiscountedPrice("");
    setAffiliateUrl("");
    setSizes(["S", "M", "L", "XL"]);
    setImageUrls([]);
    setManualImageText("");
    setExtractMsg(null);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setProductMsg(null);

    const orig = parseInt(originalPrice, 10) || 0;
    const disc = parseInt(discountedPrice, 10) || 0;

    const payload = {
      product_code: productCode.trim().toUpperCase(),
      product_type: productType,
      platform: productType === "affiliate" ? platform : null,
      title: title.trim(),
      description: description.trim() || null,
      original_price: orig,
      discounted_price: disc,
      image_urls: imageUrls,
      sizes: productType === "affiliate" ? sizes : [],
      affiliate_url: productType === "affiliate" ? affiliateUrl.trim() || null : null,
      is_active: true,
    };

    try {
      if (editingId) {
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
        setProductMsg(`Updated ${payload.product_code}.`);
      } else {
        const { error } = await supabase.from("products").insert(payload);
        if (error) throw error;
        setProductMsg(`Published ${payload.product_code} to storefront.`);
      }
      await loadAllData();
      resetForm();
    } catch (err) {
      setProductMsg(
        err instanceof Error ? err.message : "Failed to save product."
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleEditProduct = (p: Product) => {
    setEditingId(p.id);
    setProductType(p.product_type);
    setPlatform(p.platform ?? "myntra");
    setProductCode(p.product_code);
    setTitle(p.title);
    setDescription(p.description ?? "");
    setOriginalPrice(String(p.original_price));
    setDiscountedPrice(String(p.discounted_price));
    setAffiliateUrl(p.affiliate_url ?? "");
    setSizes(p.sizes ?? []);
    setImageUrls(p.image_urls ?? []);
    setProductMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleActive = async (p: Product) => {
    await supabase
      .from("products")
      .update({ is_active: !p.is_active })
      .eq("id", p.id);
    await loadAllData();
  };

  const handleDeleteProduct = async (p: Product) => {
    await supabase.from("products").delete().eq("id", p.id);
    await loadAllData();
  };

  const handleIncrementVerifiedPurchase = async (prof: ProfileRow) => {
    await supabase
      .from("profiles")
      .update({ verified_purchases: prof.verified_purchases + 1 })
      .eq("id", prof.id);
    await loadAllData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg(null);
    const { error } = await supabase
      .from("site_settings")
      .update({
        whatsapp_number: settings.whatsapp_number.trim(),
        global_daily_tryon_cap: Number(settings.global_daily_tryon_cap) || 100,
        is_tryon_enabled: settings.is_tryon_enabled,
      })
      .eq("id", 1);

    setSettingsMsg(error ? error.message : "Global settings saved.");
    setSavingSettings(false);
  };

  const liveDiscount = useMemo(() => {
    const o = parseInt(originalPrice, 10);
    const d = parseInt(discountedPrice, 10);
    if (!o || !d || o <= d) return 0;
    return Math.round(((o - d) / o) * 100);
  }, [originalPrice, discountedPrice]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (catalogFilter !== "all" && p.product_type !== catalogFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.product_code.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q)
      );
    });
  }, [products, catalogSearch, catalogFilter]);

  const [todayDate, setTodayDate] = useState("");
  useEffect(() => {
    setTodayDate(new Date().toISOString().slice(0, 10));
  }, []);

  const analytics = useMemo(() => {
    const loggedInToday = todayDate
      ? profiles.filter((p) => p.last_login_date === todayDate).length
      : 0;
    const whatsappClicks = products
      .filter((p) => p.product_type === "resell")
      .reduce((acc, p) => acc + (p.buy_clicks || 0), 0);
    const affiliateClicks = products
      .filter((p) => p.product_type === "affiliate")
      .reduce((acc, p) => acc + (p.buy_clicks || 0), 0);
    return { loggedInToday, whatsappClicks, affiliateClicks };
  }, [profiles, products, todayDate]);

  if (authLoading) {
    return (
      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center py-20">
        <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
          Verifying Studio Vault Access...
        </p>
      </main>
    );
  }

  if (!userEmail) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-16 sm:px-6">
        <div className="flex items-center gap-2 text-[#D4AF37]">
          <Lock className="h-4 w-4" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.28em]">
            Restricted Access
          </span>
        </div>
        <h1 className="mt-3 text-3xl font-light tracking-tight text-[var(--fg)]">
          Zérise Studio Vault
        </h1>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Admin command center locked to authorized Zérise founder accounts.
        </p>

        <div className="theme-transition mt-8 border border-[var(--border)] bg-[var(--surface)] p-6">
          <GoogleSignInButton
            fallbackRedirectPath="/zr-studio-vault"
            label="Admin Sign In with Google"
            onSuccess={async () => {
              const {
                data: { user },
              } = await supabase.auth.getUser();
              const email = user?.email ?? null;
              setUserEmail(email);
              if (email && ADMIN_EMAILS.includes(email.toLowerCase())) {
                await loadAllData();
              }
            }}
            onError={(msg) => setAuthMsg(msg)}
          />

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--border)]" />
            <span className="text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
              or Admin Email OTP
            </span>
            <span className="h-px flex-1 bg-[var(--border)]" />
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendAdminOtp} className="space-y-3">
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@zerise.in"
                className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)] focus:outline-none"
              />
              <TactileButton
                type="submit"
                className="w-full border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)] hover:border-[#D4AF37]"
              >
                Send Admin Code
              </TactileButton>
            </form>
          ) : (
            <form onSubmit={handleVerifyAdminOtp} className="space-y-3">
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
                Unlock Vault
              </TactileButton>
            </form>
          )}

          {authMsg && <p className="mt-4 text-xs text-[var(--muted)]">{authMsg}</p>}
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-20 text-center">
        <Lock className="mx-auto h-6 w-6 text-[#D4AF37]" />
        <h1 className="mt-4 text-xl font-medium text-[var(--fg)]">
          Access Denied
        </h1>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Signed in as <span className="text-[var(--fg)]">{userEmail}</span>. Only authorized Zérise admin accounts can access `/zr-studio-vault`.
        </p>
        <TactileButton
          type="button"
          onClick={handleSignOut}
          className="mt-6 border border-[var(--border)] px-5 py-2.5 text-xs uppercase tracking-wider text-[var(--fg)]"
        >
          Sign Out
        </TactileButton>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
            Admin Command Center
          </p>
          <h1 className="mt-1 text-2xl font-light tracking-tight text-[var(--fg)]">
            Zérise Studio Vault
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[var(--muted)]">{userEmail}</span>
          <TactileButton
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1.5 border border-[var(--border)] px-3 py-1.5 text-[11px] uppercase tracking-wider text-[var(--fg)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Exit</span>
          </TactileButton>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-8 flex flex-wrap gap-2">
        {(
          [
            { id: "analytics", label: "01 • Analytics", icon: BarChart3 },
            { id: "products", label: "02 • Product Manager", icon: Package },
            { id: "settings", label: "03 • Global Settings", icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <TactileButton
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] ${
                active
                  ? "bg-[var(--fg)] text-[var(--bg)]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[#D4AF37]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </TactileButton>
          );
        })}
      </div>

      {/* TAB 01: ANALYTICS */}
      {activeTab === "analytics" && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Users Logged In Today", value: analytics.loggedInToday },
              {
                label: "Try-Ons Today / Cap",
                value: `${settings.global_tryons_today} / ${settings.global_daily_tryon_cap}`,
              },
              { label: "WhatsApp Inquiries", value: analytics.whatsappClicks },
              { label: "Affiliate Clicks", value: analytics.affiliateClicks },
            ].map((stat) => (
              <div
                key={stat.label}
                className="theme-transition border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
                  {stat.label}
                </p>
                <p className="mt-2 text-2xl font-light text-[var(--fg)]">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Referral Leaderboard & Verified Purchases */}
          <section className="theme-transition border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-sm font-medium text-[var(--fg)]">
              Referral Leaderboard &amp; Verified Purchases (VIP Unlock)
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Users with 5+ referrals are highlighted in gold. Flip verified purchases to grant VIP status.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 px-3">Ref Code</th>
                    <th className="py-2.5 px-3">Referrals</th>
                    <th className="py-2.5 px-3">Verified Purchases</th>
                    <th className="py-2.5 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map((p) => (
                    <tr key={p.id} className="border-b border-[var(--border)]">
                      <td className="py-2.5 pr-4 text-[var(--fg)]">
                        {p.email || "—"}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[var(--muted)]">
                        {p.referral_code}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={
                            p.referral_count >= 5
                              ? "font-semibold text-[#D4AF37]"
                              : "text-[var(--fg)]"
                          }
                        >
                          {p.referral_count}
                          {p.referral_count >= 5 ? " ★" : ""}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[var(--fg)]">
                        {p.verified_purchases} / 2
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <TactileButton
                          type="button"
                          onClick={() => handleIncrementVerifiedPurchase(p)}
                          className="border border-[var(--border)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[var(--fg)] hover:border-[#D4AF37]"
                        >
                          +1 Verified Sale
                        </TactileButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 02: PRODUCT MANAGER */}
      {activeTab === "products" && (
        <div className="space-y-10">
          <form
            onSubmit={handleSaveProduct}
            className="theme-transition border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
              <div className="flex flex-wrap gap-2">
                <TactileButton
                  type="button"
                  onClick={() => setProductType("affiliate")}
                  className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] ${
                    productType === "affiliate"
                      ? "bg-[var(--fg)] text-[var(--bg)]"
                      : "border border-[var(--border)] text-[var(--fg)]"
                  }`}
                >
                  + Add Curated Pick (Affiliate)
                </TactileButton>
                <TactileButton
                  type="button"
                  onClick={() => setProductType("resell")}
                  className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] ${
                    productType === "resell"
                      ? "bg-[#D4AF37] text-[#0A0A0A]"
                      : "border border-[var(--border)] text-[var(--fg)]"
                  }`}
                >
                  + Add Zérise Product (Resell)
                </TactileButton>
              </div>

              {editingId && (
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="text-xs uppercase tracking-wider text-[var(--muted)] underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Brand Code */}
              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Brand Code (Auto-Generated)
                </label>
                <input
                  type="text"
                  required
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value.toUpperCase())}
                  className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-mono text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* Platform (Affiliate Only) */}
              {productType === "affiliate" ? (
                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                    Platform (Myntra / Meesho Only)
                  </label>
                  <div className="flex gap-2">
                    {(["myntra", "meesho"] as const).map((pl) => (
                      <TactileButton
                        key={pl}
                        type="button"
                        onClick={() => setPlatform(pl)}
                        className={`flex-1 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] ${
                          platform === pl
                            ? "border border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                            : "border border-[var(--border)] text-[var(--fg)]"
                        }`}
                      >
                        {pl}
                      </TactileButton>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-end pb-2 text-xs text-[#D4AF37]">
                  Auto-wires {productCode} &amp; discounted price to Order on WhatsApp.
                </div>
              )}

              {/* Affiliate URL + Hybrid Extractor */}
              {productType === "affiliate" && (
                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                    Myntra / Meesho Product URL (Auto-Extracts Images)
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="flex flex-1 items-center border border-[var(--border)] bg-[var(--bg)] px-3">
                      <Link2 className="h-4 w-4 text-[var(--muted)]" />
                      <input
                        type="url"
                        value={affiliateUrl}
                        onChange={(e) => setAffiliateUrl(e.target.value)}
                        placeholder="https://www.myntra.com/..."
                        className="w-full bg-transparent px-2.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none"
                      />
                    </div>
                    <TactileButton
                      type="button"
                      disabled={extracting}
                      onClick={handleExtractFromUrl}
                      className="border border-[#D4AF37] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF37]"
                    >
                      {extracting ? "Extracting..." : "Extract Images"}
                    </TactileButton>
                  </div>
                  {extractMsg && (
                    <p className="mt-1.5 text-xs text-[var(--muted)]">{extractMsg}</p>
                  )}
                </div>
              )}

              {/* Title */}
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Product Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Structured Wool Blend Blazer"
                  className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* Description */}
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Short Editorial Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* Pricing */}
              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Original Price (₹)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="4999"
                  className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Discounted Price (₹){" "}
                  {liveDiscount > 0 && (
                    <span className="ml-2 bg-[#D4AF37] px-1.5 py-0.5 text-[10px] font-bold text-[#0A0A0A]">
                      {liveDiscount}% OFF
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={discountedPrice}
                  onChange={(e) => setDiscountedPrice(e.target.value)}
                  placeholder="2499"
                  className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* Sizes (Affiliate Only) */}
              {productType === "affiliate" && (
                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                    Available Sizes
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_SIZES.map((s) => {
                      const active = sizes.includes(s);
                      return (
                        <TactileButton
                          key={s}
                          type="button"
                          onClick={() => toggleSize(s)}
                          className={`px-3 py-1.5 text-xs font-medium ${
                            active
                              ? "border border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                              : "border border-[var(--border)] text-[var(--fg)]"
                          }`}
                        >
                          {s}
                        </TactileButton>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Zero-Storage Image Preview Grid + Manual Fallback */}
              <div className="md:col-span-2 space-y-3 border-t border-[var(--border)] pt-4">
                <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Product Image URLs (0 MB Storage • Keep / Reorder / Remove)
                </label>

                {imageUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
                    {imageUrls.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative border border-[var(--border)] bg-[var(--bg)] p-1.5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Preview ${idx + 1}`}
                          className="aspect-[3/4] w-full object-cover"
                        />
                        <div className="mt-1.5 flex items-center justify-between">
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => moveImage(idx, -1)}
                              className="p-1 text-[var(--muted)] hover:text-[var(--fg)]"
                              aria-label="Move earlier"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveImage(idx, 1)}
                              className="p-1 text-[var(--muted)] hover:text-[var(--fg)]"
                              aria-label="Move later"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="p-1 text-[var(--muted)] hover:text-[#D4AF37]"
                            aria-label="Remove image"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                    Paste Direct Image URLs — One Per Line (Fallback)
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <textarea
                      rows={2}
                      value={manualImageText}
                      onChange={(e) => setManualImageText(e.target.value)}
                      placeholder="https://assets.myntassets.com/..."
                      className="flex-1 border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:outline-none"
                    />
                    <TactileButton
                      type="button"
                      onClick={handleAddManualImages}
                      className="flex items-center justify-center gap-1.5 border border-[var(--border)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg)] hover:border-[#D4AF37]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add URLs</span>
                    </TactileButton>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <TactileButton
                type="submit"
                disabled={savingProduct}
                className="bg-[var(--fg)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
              >
                {savingProduct
                  ? "Saving..."
                  : editingId
                  ? "Update Product"
                  : "Publish Product"}
              </TactileButton>
              {productMsg && (
                <span className="flex items-center gap-1.5 text-xs text-[#D4AF37]">
                  <Check className="h-3.5 w-3.5" />
                  {productMsg}
                </span>
              )}
            </div>
          </form>

          {/* Active Catalog Table with Search */}
          <section className="theme-transition border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-[var(--fg)]">
                Active Catalog ({filteredCatalog.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5">
                  <Search className="h-3.5 w-3.5 text-[var(--muted)]" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search ZR-XXX or title..."
                    className="ml-2 bg-transparent text-xs text-[var(--fg)] focus:outline-none"
                  />
                </div>
                {(["all", "affiliate", "resell"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCatalogFilter(f)}
                    className={`px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider ${
                      catalogFilter === f
                        ? "bg-[var(--fg)] text-[var(--bg)]"
                        : "border border-[var(--border)] text-[var(--muted)]"
                    }`}
                  >
                    {f === "all"
                      ? "All"
                      : f === "affiliate"
                      ? "Curated Picks"
                      : "Zérise Products"}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                    <th className="py-2.5 pr-3">Code</th>
                    <th className="py-2.5 px-3">Title</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Price</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCatalog.map((p) => (
                    <tr key={p.id} className="border-b border-[var(--border)]">
                      <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--fg)]">
                        {p.product_code}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--fg)]">{p.title}</td>
                      <td className="py-2.5 px-3 uppercase text-[var(--muted)]">
                        {p.product_type === "affiliate"
                          ? p.platform || "affiliate"
                          : "Zérise"}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--fg)]">
                        ₹{p.discounted_price.toLocaleString("en-IN")}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={
                            p.is_active ? "text-[#D4AF37]" : "text-[var(--muted)]"
                          }
                        >
                          {p.is_active ? "Active" : "Hidden"}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditProduct(p)}
                            title="Edit"
                            className="p-1 text-[var(--muted)] hover:text-[var(--fg)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(p)}
                            title={p.is_active ? "Hide" : "Show"}
                            className="p-1 text-[var(--muted)] hover:text-[var(--fg)]"
                          >
                            {p.is_active ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                          </button>
                          {p.affiliate_url && (
                            <a
                              href={p.affiliate_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 text-[var(--muted)] hover:text-[var(--fg)]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            title="Delete"
                            className="p-1 text-[var(--muted)] hover:text-[#D4AF37]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredCatalog.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-[var(--muted)]"
                      >
                        No products in catalog yet. Publish your first item above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 03: GLOBAL SETTINGS */}
      {activeTab === "settings" && (
        <form
          onSubmit={handleSaveSettings}
          className="theme-transition max-w-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5"
        >
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
              WhatsApp Number (Country Code + Digits, e.g. 919188631390)
            </label>
            <input
              type="text"
              required
              value={settings.whatsapp_number}
              onChange={(e) =>
                setSettings({ ...settings, whatsapp_number: e.target.value })
              }
              className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-mono text-sm text-[var(--fg)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
              Global Daily Try-On Cap (Protects Free Hugging Face API)
            </label>
            <input
              type="number"
              required
              min={1}
              value={settings.global_daily_tryon_cap}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  global_daily_tryon_cap: parseInt(e.target.value, 10) || 100,
                })
              }
              className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
            <div>
              <p className="text-xs font-medium text-[var(--fg)]">
                Studio Fitting Room Status
              </p>
              <p className="text-[11px] text-[var(--muted)]">
                Toggle off to enable maintenance mode for Virtual Try-On.
              </p>
            </div>
            <TactileButton
              type="button"
              onClick={() =>
                setSettings({
                  ...settings,
                  is_tryon_enabled: !settings.is_tryon_enabled,
                })
              }
              className={`px-4 py-1.5 text-xs font-semibold uppercase tracking-wider ${
                settings.is_tryon_enabled
                  ? "bg-[#D4AF37] text-[#0A0A0A]"
                  : "border border-[var(--border)] text-[var(--muted)]"
              }`}
            >
              {settings.is_tryon_enabled ? "Live" : "Paused"}
            </TactileButton>
          </div>

          <div className="flex items-center gap-4">
            <TactileButton
              type="submit"
              disabled={savingSettings}
              className="bg-[var(--fg)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
            >
              {savingSettings ? "Saving..." : "Save Settings"}
            </TactileButton>
            {settingsMsg && (
              <span className="text-xs text-[#D4AF37]">{settingsMsg}</span>
            )}
          </div>
        </form>
      )}
    </main>
  );
}
