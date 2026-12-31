"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Image as ImageIcon,
  Link2,
  Layers,
  Lock,
  LogOut,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Shuffle,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  CATEGORIES,
  ColorVariant,
  CustomHangingStyle,
  HangingPreset,
  LinkStatus,
  LiveSale,
  Product,
  ProductType,
  AffiliatePlatform,
  PromoBanner,
  SiteSettings,
} from "@/types/product";
import { TactileButton } from "@/components/TactileButton";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { BrandLoader } from "@/components/Preloader";
import { EventHangings } from "@/components/EventHangings";
import { compressProductImage } from "@/lib/imageCompression";

const ADMIN_EMAILS = ["shanmaxshaji@gmail.com", "zerise.in@gmail.com"];
const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Free Size"];
const CATEGORY_OPTIONS = CATEGORIES.filter(
  (c) => c !== "All" && c !== "Men" && c !== "Women" && c !== "Kids"
);
const GENDER_OPTIONS = ["Men", "Women", "Kids", "Unisex"];
const FIT_OPTIONS = ["Oversized", "Relaxed", "Boxy", "Regular", "Slim"];
const OCCASION_OPTIONS = ["Casual", "Streetwear", "Festive", "Formal", "Party"];

interface ProfileRow {
  id: string;
  email: string | null;
  referral_code: string;
  referral_claimed: boolean;
  referral_count: number;
  verified_purchases: number;
  daily_tries_used: number;
  last_login_date: string;
}

interface BulkDraftItem {
  id: string;
  product_code: string;
  wishlink_url: string;
  platform: AffiliatePlatform;
  title: string;
  caption: string;
  description: string;
  category: string;
  sub_category: string;
  gender: string;
  fit_type: string;
  occasion: string;
  fabric: string;
  color_tag: string;
  care_instructions: string;
  shipping_note: string;
  highlights_text: string;
  discounted_price: string;
  original_price: string;
  image_urls_text: string;
  sizes: string[];
  is_featured: boolean;
  is_new_drop: boolean;
  tryon_enabled: boolean;
  is_active: boolean;
  status: "success" | "partial" | "blocked";
}

type AdminTab =
  | "analytics"
  | "products"
  | "bulk_import"
  | "live_sales"
  | "hangings"
  | "banners"
  | "settings";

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
  const router = useRouter();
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
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [bannerCtaLink, setBannerCtaLink] = useState("/shop/all");
  const [bannerUploading, setBannerUploading] = useState(false);
  const [bannerSaving, setBannerSaving] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [bannerLinkEdits, setBannerLinkEdits] = useState<Record<string, string>>({});
  const [settings, setSettings] = useState<SiteSettings>({
    id: 1,
    whatsapp_number: "919188631390",
    global_daily_tryon_cap: 100,
    global_tryons_today: 0,
    is_tryon_enabled: true,
  });

  // V2 Product Form State (17 Fields)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productType, setProductType] = useState<ProductType>("affiliate");
  const [platform, setPlatform] = useState<AffiliatePlatform>("myntra");
  const [productCode, setProductCode] = useState("ZR-001");
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState<string>("Shirts");
  const [subCategory, setSubCategory] = useState("");
  const [gender, setGender] = useState("Unisex");
  const [fitType, setFitType] = useState("Oversized");
  const [fabric, setFabric] = useState("");
  const [colorTag, setColorTag] = useState("");
  const [occasion, setOccasion] = useState("Casual");
  const [careInstructions, setCareInstructions] = useState("");
  const [shippingNote, setShippingNote] = useState("");
  const [description, setDescription] = useState("");
  const [highlightsText, setHighlightsText] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [discountedPrice, setDiscountedPrice] = useState("");
  const [directProductUrl, setDirectProductUrl] = useState("");
  const [affiliateUrl, setAffiliateUrl] = useState("");
  const [sizes, setSizes] = useState<string[]>(["S", "M", "L", "XL"]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewDrop, setIsNewDrop] = useState(true);
  const [tryonEnabled, setTryonEnabled] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [pairWithCodes, setPairWithCodes] = useState<string[]>([]);
  const [pairSearch, setPairSearch] = useState("");

  // Live Sales State
  const [liveSales, setLiveSales] = useState<LiveSale[]>([]);
  const [saleEditingId, setSaleEditingId] = useState<string | null>(null);
  const [saleTitle, setSaleTitle] = useState("");
  const [saleSubtitle, setSaleSubtitle] = useState("");
  const [salePlatform, setSalePlatform] = useState<AffiliatePlatform>("myntra");
  const [saleWishlinkUrl, setSaleWishlinkUrl] = useState("");
  const [saleBadgeText, setSaleBadgeText] = useState("LIVE SALE");
  const [saleBannerUrl, setSaleBannerUrl] = useState("");
  const [saleSortOrder, setSaleSortOrder] = useState("0");
  const [saleIsActive, setSaleIsActive] = useState(true);
  const [savingSale, setSavingSale] = useState(false);
  const [saleMsg, setSaleMsg] = useState<string | null>(null);

  // Link Guard State
  const [verifyingLinks, setVerifyingLinks] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  // Event Hangings State
  const [activeHanging, setActiveHanging] = useState<HangingPreset>("none");
  const [customHangingText, setCustomHangingText] = useState("");
  const [customHangingColors, setCustomHangingColors] = useState<
    [string, string, string]
  >(["#D4AF37", "#FFFFFF", "#0A0A0A"]);
  const [customHangingStyle, setCustomHangingStyle] =
    useState<CustomHangingStyle>("bunting");
  const [savingHanging, setSavingHanging] = useState(false);
  const [hangingMsg, setHangingMsg] = useState<string | null>(null);
  const [showSantaHat, setShowSantaHat] = useState(false);
  const [showSnowfall, setShowSnowfall] = useState(false);
  const [show2027, setShow2027] = useState(false);

  // Bulk Wishlink Importer State
  const [bulkDirectUrlsText, setBulkDirectUrlsText] = useState("");
  const [bulkWishlinkUrlsText, setBulkWishlinkUrlsText] = useState("");
  const [bulkDefaultCategory, setBulkDefaultCategory] = useState<string>("Shirts");
  const [bulkDefaultSaleTag, setBulkDefaultSaleTag] = useState("");
  const [bulkDefaultActive, setBulkDefaultActive] = useState(true);
  const [bulkFetching, setBulkFetching] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkMsg, setBulkMsg] = useState<string | null>(null);
  const [bulkItems, setBulkItems] = useState<BulkDraftItem[]>([]);
  const [colorVariants, setColorVariants] = useState<ColorVariant[]>([]);
  const [variantName, setVariantName] = useState("");
  const [variantHex, setVariantHex] = useState("#0A0A0A");
  const [variantOriginalPrice, setVariantOriginalPrice] = useState("");
  const [variantDiscountedPrice, setVariantDiscountedPrice] = useState("");
  const [variantImagesText, setVariantImagesText] = useState("");
  const [uploadingVariantImages, setUploadingVariantImages] = useState(false);
  const [variantUploadMsg, setVariantUploadMsg] = useState<string | null>(null);
  const [manualImageText, setManualImageText] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractMsg, setExtractMsg] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productMsg, setProductMsg] = useState<string | null>(null);

  // Catalog Search & Filter
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogFilter, setCatalogFilter] = useState<"all" | ProductType>("all");
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState("All");

  // Settings Save State
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoMsg, setVideoMsg] = useState<string | null>(null);

  const isAdmin =
    userEmail !== null && ADMIN_EMAILS.includes(userEmail.toLowerCase());

  const loadAllData = useCallback(async () => {
    const [{ data: prods }, { data: profs }, { data: site }, { data: sales }] =
      await Promise.all([
        supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("profiles")
          .select(
            "id, email, referral_code, referral_claimed, referral_count, verified_purchases, daily_tries_used, last_login_date"
          )
          .order("referral_count", { ascending: false }),
        supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        supabase
          .from("live_sales")
          .select("*")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false }),
      ]);

    if (prods) {
      const list = prods as Product[];
      setProducts(list);
      if (!editingId) {
        setProductCode(getNextBrandCode(list));
      }
    }
    if (profs) setProfiles(profs as ProfileRow[]);
    if (site) {
      const s = site as SiteSettings;
      setSettings(s);
      if (s.active_hanging) setActiveHanging(s.active_hanging);
      setCustomHangingText(s.custom_hanging_text ?? "");
      if (Array.isArray(s.custom_hanging_colors) && s.custom_hanging_colors.length >= 3) {
        setCustomHangingColors([
          s.custom_hanging_colors[0],
          s.custom_hanging_colors[1],
          s.custom_hanging_colors[2],
        ]);
      }
      if (s.custom_hanging_style) setCustomHangingStyle(s.custom_hanging_style);
      setShowSantaHat(Boolean(s.show_santa_hat));
      setShowSnowfall(Boolean(s.show_snowfall));
      setShow2027(Boolean(s.show_2027));
    }
    if (sales) setLiveSales(sales as LiveSale[]);

    try {
      const bRes = await fetch("/api/admin/banners");
      if (bRes.ok) {
        const bData = await bRes.json();
        if (Array.isArray(bData.banners)) {
          setBanners(bData.banners as PromoBanner[]);
          const map: Record<string, string> = {};
          for (const b of bData.banners as PromoBanner[]) {
            map[b.id] = b.cta_link;
          }
          setBannerLinkEdits(map);
        }
      }
    } catch {
      // Ignore if table not yet migrated
    }
  }, [supabase, editingId]);

  const handleUploadBannerFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerUploading(true);
    setBannerMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload-banner", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerMsg(data.error || "Banner upload failed.");
      } else if (data.url) {
        setBannerImageUrl(data.url);
        setBannerMsg("Banner image uploaded.");
      }
    } catch {
      setBannerMsg("Banner upload failed.");
    } finally {
      setBannerUploading(false);
    }
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle.trim() || !bannerImageUrl.trim()) {
      setBannerMsg("Title and image URL are required.");
      return;
    }
    setBannerSaving(true);
    setBannerMsg(null);
    try {
      const nextOrder =
        banners.reduce((max, b) => Math.max(max, b.display_order || 0), 0) + 1;
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: bannerTitle.trim(),
          image_url: bannerImageUrl.trim(),
          cta_link: bannerCtaLink.trim() || "/shop/all",
          display_order: nextOrder,
          is_active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerMsg(data.error || "Could not add banner.");
      } else {
        setBannerTitle("");
        setBannerImageUrl("");
        setBannerCtaLink("/shop/all");
        setBannerMsg("Banner added to homepage carousel.");
        await loadAllData();
      }
    } finally {
      setBannerSaving(false);
    }
  };

  const handleSeedDefaultBanners = async () => {
    setBannerSaving(true);
    setBannerMsg(null);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seedDefaults: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerMsg(data.error || "Could not seed default banners.");
      } else {
        setBannerMsg("Seeded the 4 default promo banners.");
        await loadAllData();
      }
    } finally {
      setBannerSaving(false);
    }
  };

  const handleToggleBannerActive = async (banner: PromoBanner) => {
    await fetch("/api/admin/banners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: banner.id, is_active: !banner.is_active }),
    });
    await loadAllData();
  };

  const handleSaveBannerLink = async (banner: PromoBanner) => {
    const nextLink = (bannerLinkEdits[banner.id] ?? banner.cta_link).trim();
    if (!nextLink) return;
    await fetch("/api/admin/banners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: banner.id, cta_link: nextLink }),
    });
    setBannerMsg(`Updated destination for "${banner.title}".`);
    await loadAllData();
  };

  const handleMoveBanner = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const current = banners[idx];
    const swap = banners[targetIdx];
    await Promise.all([
      fetch("/api/admin/banners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: current.id, display_order: swap.display_order }),
      }),
      fetch("/api/admin/banners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: swap.id, display_order: current.display_order }),
      }),
    ]);
    await loadAllData();
  };

  const handleDeleteBanner = async (id: string) => {
    await fetch(`/api/admin/banners?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadAllData();
  };

  useEffect(() => {
    (async () => {
      setAuthLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const email = user?.email ?? null;
      setUserEmail(email);

      if (email && !ADMIN_EMAILS.includes(email.toLowerCase())) {
        // Strict isolation: immediately redirect unauthorized logged-in users to /
        router.replace("/");
        return;
      }

      if (email && ADMIN_EMAILS.includes(email.toLowerCase())) {
        await loadAllData();
      }
      setAuthLoading(false);
    })();
  }, [supabase, loadAllData, router]);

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
      const email = user?.email ?? null;
      setUserEmail(email);
      if (email && ADMIN_EMAILS.includes(email.toLowerCase())) {
        await loadAllData();
      } else {
        router.replace("/");
      }
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUserEmail(null);
  };

  const handleExtractFromUrl = async () => {
    const target = directProductUrl.trim() || affiliateUrl.trim();
    if (!target) return;
    setExtracting(true);
    setExtractMsg(null);
    try {
      const res = await fetch("/api/extract-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExtractMsg(data.error || "Extraction failed.");
      } else {
        if (data.platform) setPlatform(data.platform);
        if (data.title && !title) setTitle(data.title);
        if (data.caption && !caption) setCaption(data.caption);
        if (data.description && !description) setDescription(data.description);
        if (data.category) setCategory(data.category);
        if (data.sub_category && !subCategory) setSubCategory(data.sub_category);
        if (data.gender) setGender(data.gender);
        if (data.color_tag && !colorTag) setColorTag(data.color_tag);
        if (data.fit_type) setFitType(data.fit_type);
        if (data.occasion) setOccasion(data.occasion);
        if (data.fabric && !fabric) setFabric(data.fabric);
        if (data.care_instructions && !careInstructions) {
          setCareInstructions(data.care_instructions);
        }
        if (data.shipping_note && !shippingNote) setShippingNote(data.shipping_note);
        if (Array.isArray(data.highlights) && data.highlights.length > 0 && !highlightsText) {
          setHighlightsText(data.highlights.join("\n"));
        }
        if (data.discounted_price && !discountedPrice) {
          setDiscountedPrice(String(data.discounted_price));
        }
        if (data.original_price && !originalPrice) {
          setOriginalPrice(String(data.original_price));
        }
        if (Array.isArray(data.image_urls) && data.image_urls.length > 0) {
          setImageUrls((prev) =>
            Array.from(new Set([...prev, ...data.image_urls]))
          );
        }
        setExtractMsg(
          data.message ||
            `Auto-filled product details (${data.image_urls?.length || 0} images).`
        );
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

  const handleUploadProductFiles = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImages(true);
    setUploadMsg(`Compressing & uploading ${files.length} image(s)...`);
    const uploaded: string[] = [];

    try {
      for (const file of files) {
        const compressedBlob = await compressProductImage(file, 1200, 1500);
        const formData = new FormData();
        formData.append("file", compressedBlob, "product.webp");

        const res = await fetch("/api/upload-product-image", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (res.ok && data.url) {
          uploaded.push(data.url);
        }
      }

      if (uploaded.length > 0) {
        setImageUrls((prev) => Array.from(new Set([...prev, ...uploaded])));
        setUploadMsg(
          `Uploaded ${uploaded.length} HD WebP image(s) (auto-compressed).`
        );
      } else {
        setUploadMsg("Upload failed. Please try again.");
      }
    } catch {
      setUploadMsg("Upload failed. Please try again.");
    } finally {
      setUploadingImages(false);
      e.target.value = "";
    }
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
    setCaption("");
    setCategory("Shirts");
    setSubCategory("");
    setGender("Unisex");
    setFitType("Oversized");
    setFabric("");
    setColorTag("");
    setOccasion("Casual");
    setCareInstructions("");
    setShippingNote("");
    setDescription("");
    setHighlightsText("");
    setOriginalPrice("");
    setDiscountedPrice("");
    setDirectProductUrl("");
    setAffiliateUrl("");
    setSizes(["S", "M", "L", "XL"]);
    setIsFeatured(false);
    setIsNewDrop(true);
    setTryonEnabled(true);
    setIsActive(true);
    setImageUrls([]);
    setPairWithCodes([]);
    setPairSearch("");
    setColorVariants([]);
    setVariantName("");
    setVariantOriginalPrice("");
    setVariantDiscountedPrice("");
    setVariantImagesText("");
    setVariantUploadMsg(null);
    setManualImageText("");
    setExtractMsg(null);
  };

  const handleUploadVariantFiles = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingVariantImages(true);
    setVariantUploadMsg(`Compressing & uploading ${files.length} image(s)...`);
    const uploaded: string[] = [];

    try {
      for (const file of files) {
        const compressedBlob = await compressProductImage(file, 1200, 1500);
        const formData = new FormData();
        formData.append("file", compressedBlob, "variant.webp");

        const res = await fetch("/api/upload-product-image", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (res.ok && data.url) {
          uploaded.push(data.url);
        }
      }

      if (uploaded.length > 0) {
        setVariantImagesText((prev) =>
          [prev.trim(), ...uploaded].filter(Boolean).join("\n")
        );
        setVariantUploadMsg(`Uploaded ${uploaded.length} variant image(s).`);
      } else {
        setVariantUploadMsg("Variant upload failed. Please try again.");
      }
    } catch {
      setVariantUploadMsg("Variant upload failed. Please try again.");
    } finally {
      setUploadingVariantImages(false);
      e.target.value = "";
    }
  };

  const handleAddColorVariant = () => {
    const name = variantName.trim();
    const urls = variantImagesText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^https?:\/\//i.test(l));
    if (!name || urls.length === 0) return;
    const orig = parseInt(variantOriginalPrice, 10);
    const disc = parseInt(variantDiscountedPrice, 10);
    setColorVariants((prev) => [
      ...prev,
      {
        name,
        hex: variantHex,
        image_urls: urls,
        ...(orig > 0 ? { original_price: orig } : {}),
        ...(disc > 0 ? { discounted_price: disc } : {}),
      },
    ]);
    setVariantName("");
    setVariantOriginalPrice("");
    setVariantDiscountedPrice("");
    setVariantImagesText("");
    setVariantUploadMsg(null);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setProductMsg(null);

    const orig = parseInt(originalPrice, 10) || 0;
    const disc = parseInt(discountedPrice, 10) || 0;
    const highlights = highlightsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const payload = {
      product_code: productCode.trim().toUpperCase(),
      product_type: productType,
      platform: productType === "affiliate" ? platform : null,
      title: title.trim(),
      caption: caption.trim() || null,
      category,
      sub_category: subCategory.trim() || null,
      gender,
      fit_type: fitType,
      fabric: fabric.trim() || null,
      color_tag: colorTag.trim() || null,
      color_variants: colorVariants,
      occasion,
      care_instructions: careInstructions.trim() || null,
      shipping_note: shippingNote.trim() || null,
      description: description.trim() || null,
      highlights,
      original_price: orig,
      discounted_price: disc,
      image_urls: imageUrls,
      sizes,
      affiliate_url: productType === "affiliate" ? affiliateUrl.trim() || null : null,
      is_featured: isFeatured,
      is_new_drop: isNewDrop,
      tryon_enabled: tryonEnabled,
      is_active: isActive,
      pair_with_codes: pairWithCodes,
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
    setCaption(p.caption ?? "");
    setCategory(p.category || "Shirts");
    setSubCategory(p.sub_category ?? "");
    setGender(p.gender ?? "Unisex");
    setFitType(p.fit_type ?? "Oversized");
    setFabric(p.fabric ?? "");
    setColorTag(p.color_tag ?? "");
    setColorVariants(p.color_variants ?? []);
    setOccasion(p.occasion ?? "Casual");
    setCareInstructions(p.care_instructions ?? "");
    setShippingNote(p.shipping_note ?? "");
    setDescription(p.description ?? "");
    setHighlightsText((p.highlights ?? []).join("\n"));
    setOriginalPrice(String(p.original_price));
    setDiscountedPrice(String(p.discounted_price));
    setAffiliateUrl(p.affiliate_url ?? "");
    setSizes(p.sizes ?? []);
    setIsFeatured(Boolean(p.is_featured));
    setIsNewDrop(p.is_new_drop ?? true);
    setTryonEnabled(p.tryon_enabled ?? true);
    setIsActive(p.is_active ?? true);
    setImageUrls(p.image_urls ?? []);
    setPairWithCodes(p.pair_with_codes ?? []);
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

  const resetSaleForm = () => {
    setSaleEditingId(null);
    setSaleTitle("");
    setSaleSubtitle("");
    setSalePlatform("myntra");
    setSaleWishlinkUrl("");
    setSaleBadgeText("LIVE SALE");
    setSaleBannerUrl("");
    setSaleSortOrder("0");
    setSaleIsActive(true);
  };

  const handleSaveSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSale(true);
    setSaleMsg(null);
    const payload = {
      title: saleTitle.trim(),
      subtitle: saleSubtitle.trim() || null,
      platform: salePlatform,
      wishlink_url: saleWishlinkUrl.trim(),
      badge_text: saleBadgeText.trim() || "LIVE SALE",
      banner_image_url: saleBannerUrl.trim() || null,
      sort_order: parseInt(saleSortOrder, 10) || 0,
      is_active: saleIsActive,
    };

    try {
      if (saleEditingId) {
        const { error } = await supabase
          .from("live_sales")
          .update(payload)
          .eq("id", saleEditingId);
        if (error) throw error;
        setSaleMsg("Updated live sale banner.");
      } else {
        const { error } = await supabase.from("live_sales").insert(payload);
        if (error) throw error;
        setSaleMsg("Published live sale banner.");
      }
      await loadAllData();
      resetSaleForm();
    } catch (err) {
      setSaleMsg(
        err instanceof Error ? err.message : "Failed to save live sale."
      );
    } finally {
      setSavingSale(false);
    }
  };

  const handleEditSale = (s: LiveSale) => {
    setSaleEditingId(s.id);
    setSaleTitle(s.title);
    setSaleSubtitle(s.subtitle ?? "");
    setSalePlatform(s.platform);
    setSaleWishlinkUrl(s.wishlink_url);
    setSaleBadgeText(s.badge_text || "LIVE SALE");
    setSaleBannerUrl(s.banner_image_url ?? "");
    setSaleSortOrder(String(s.sort_order ?? 0));
    setSaleIsActive(s.is_active ?? true);
    setSaleMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleSaleActive = async (s: LiveSale) => {
    await supabase
      .from("live_sales")
      .update({ is_active: !s.is_active })
      .eq("id", s.id);
    await loadAllData();
  };

  const handleDeleteSale = async (s: LiveSale) => {
    await supabase.from("live_sales").delete().eq("id", s.id);
    await loadAllData();
  };

  const handleVerifyAllLinks = async () => {
    setVerifyingLinks(true);
    setVerifyMsg(null);
    try {
      const res = await fetch("/api/admin/verify-links", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Link verification failed");
      const s = data.summary;
      setVerifyMsg(
        `Checked ${s.total} links: ${s.healthy} healthy, ${s.check_needed} check needed, ${s.broken} broken.`
      );
      await loadAllData();
    } catch (err) {
      setVerifyMsg(
        err instanceof Error ? err.message : "Link verification failed."
      );
    } finally {
      setVerifyingLinks(false);
    }
  };

  const handleOverrideProductLink = async (p: Product, status: LinkStatus) => {
    await supabase
      .from("products")
      .update({ link_status: status, last_checked_at: new Date().toISOString() })
      .eq("id", p.id);
    await loadAllData();
  };

  const handleOverrideSaleLink = async (s: LiveSale, status: LinkStatus) => {
    await supabase
      .from("live_sales")
      .update({ link_status: status, last_checked_at: new Date().toISOString() })
      .eq("id", s.id);
    await loadAllData();
  };

  const handleRandomizeHanging = () => {
    const styles: CustomHangingStyle[] = [
      "bunting",
      "lanterns",
      "flowers",
      "stars",
      "tags",
      "baubles",
    ];
    const palettes: [string, string, string][] = [
      ["#D4AF37", "#FFFFFF", "#0A0A0A"],
      ["#E11D48", "#FFF1F2", "#0A0A0A"],
      ["#059669", "#ECFDF5", "#D4AF37"],
      ["#7C3AED", "#F5F3FF", "#FBBF24"],
      ["#EA580C", "#FFF7ED", "#0A0A0A"],
      ["#0284C7", "#F0F9FF", "#D4AF37"],
    ];
    const randStyle = styles[Math.floor(Math.random() * styles.length)];
    const randPalette = palettes[Math.floor(Math.random() * palettes.length)];
    setActiveHanging("custom");
    setCustomHangingStyle(randStyle);
    setCustomHangingColors(randPalette);
    setHangingMsg(null);
  };

  const handlePublishHanging = async () => {
    setSavingHanging(true);
    setHangingMsg(null);
    const { error } = await supabase
      .from("site_settings")
      .update({
        active_hanging: activeHanging,
        custom_hanging_text: customHangingText.trim() || null,
        custom_hanging_colors: customHangingColors,
        custom_hanging_style: customHangingStyle,
        show_santa_hat: showSantaHat,
        show_snowfall: showSnowfall,
        show_2027: show2027,
      })
      .eq("id", 1);
    if (error) {
      setHangingMsg(error.message);
    } else {
      setHangingMsg("Event hanging published live to homepage!");
      await loadAllData();
    }
    setSavingHanging(false);
  };

  const parsedDirectUrls = useMemo(
    () =>
      bulkDirectUrlsText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => /^https?:\/\//i.test(l)),
    [bulkDirectUrlsText]
  );

  const parsedWishlinkUrls = useMemo(
    () =>
      bulkWishlinkUrlsText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => /^https?:\/\//i.test(l)),
    [bulkWishlinkUrlsText]
  );

  const bulkLinesMatch =
    parsedDirectUrls.length > 0 &&
    parsedDirectUrls.length === parsedWishlinkUrls.length;

  const handleBulkFetch = async () => {
    if (!bulkLinesMatch) {
      setBulkMsg(
        "Line counts don't match — make sure each Wishlink matches the same line number as its product link."
      );
      return;
    }

    const pairedItems = parsedDirectUrls.map((direct_url, idx) => ({
      direct_url,
      wishlink_url: parsedWishlinkUrls[idx],
    }));

    setBulkFetching(true);
    setBulkMsg(null);
    const collected: BulkDraftItem[] = [];

    try {
      const chunkSize = 5;
      for (let i = 0; i < pairedItems.length; i += chunkSize) {
        const chunk = pairedItems.slice(i, i + chunkSize);
        setBulkProgress(
          `Fetching ${i + 1}–${Math.min(i + chunkSize, pairedItems.length)} of ${pairedItems.length}...`
        );

        const res = await fetch("/api/admin/bulk-fetch-wishlink", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: chunk }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Bulk fetch failed.");
        }

        const fetched = (data.items || []) as Array<{
          wishlink_url: string;
          affiliate_url: string;
          platform: "myntra" | "meesho" | null;
          title: string;
          caption: string;
          description: string;
          category: string;
          sub_category: string;
          gender: string;
          color_tag: string;
          fit_type: string;
          occasion: string;
          fabric: string;
          care_instructions: string;
          shipping_note: string;
          highlights: string[];
          image_urls: string[];
          image_url: string;
          discounted_price: number | null;
          original_price: number | null;
          status: "success" | "partial" | "blocked";
        }>;

        let maxNum = 0;
        for (const p of products) {
          const m = p.product_code.match(/^ZR-(\d+)$/i);
          if (m) {
            const n = parseInt(m[1], 10);
            if (n > maxNum) maxNum = n;
          }
        }

        fetched.forEach((it, idx) => {
          const code = `ZR-${String(maxNum + collected.length + 1).padStart(3, "0")}`;
          const imgs =
            Array.isArray(it.image_urls) && it.image_urls.length > 0
              ? it.image_urls
              : it.image_url
              ? [it.image_url]
              : [];
          collected.push({
            id: `${Date.now()}-${i + idx}`,
            product_code: code,
            wishlink_url: it.affiliate_url || it.wishlink_url,
            platform: it.platform === "meesho" ? "meesho" : "myntra",
            title: it.title || "",
            caption: it.caption || "",
            description: it.description || "",
            category: it.category || bulkDefaultCategory,
            sub_category: bulkDefaultSaleTag.trim() || it.sub_category || "",
            gender: it.gender || "Unisex",
            fit_type: it.fit_type || "Regular",
            occasion: it.occasion || "Casual",
            fabric: it.fabric || "",
            color_tag: it.color_tag || "",
            care_instructions: it.care_instructions || "",
            shipping_note: it.shipping_note || "",
            highlights_text: Array.isArray(it.highlights)
              ? it.highlights.join("\n")
              : "",
            discounted_price: it.discounted_price ? String(it.discounted_price) : "",
            original_price: it.original_price ? String(it.original_price) : "",
            image_urls_text: imgs.join("\n"),
            sizes: ["S", "M", "L", "XL"],
            is_featured: false,
            is_new_drop: true,
            tryon_enabled: true,
            is_active: bulkDefaultActive,
            status: it.status,
          });
        });
      }

      setBulkItems(collected);
      setBulkProgress(null);
      setBulkMsg(`Fetched ${collected.length} link(s). Review below and click Import.`);
    } catch (err) {
      setBulkProgress(null);
      setBulkMsg(err instanceof Error ? err.message : "Bulk fetch failed.");
    } finally {
      setBulkFetching(false);
    }
  };

  const handleBulkUploadImages = async (
    itemId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setBulkMsg(`Uploading ${files.length} image(s)...`);
    const uploaded: string[] = [];
    try {
      for (const file of files) {
        const compressedBlob = await compressProductImage(file, 1200, 1500);
        const formData = new FormData();
        formData.append("file", compressedBlob, "bulk-product.webp");
        const res = await fetch("/api/upload-product-image", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (res.ok && data.url) {
          uploaded.push(data.url);
        }
      }
      if (uploaded.length > 0) {
        setBulkItems((prev) =>
          prev.map((row) =>
            row.id === itemId
              ? {
                  ...row,
                  image_urls_text: [row.image_urls_text.trim(), ...uploaded]
                    .filter(Boolean)
                    .join("\n"),
                }
              : row
          )
        );
        setBulkMsg(`Uploaded ${uploaded.length} image(s).`);
      } else {
        setBulkMsg("Image upload failed.");
      }
    } catch {
      setBulkMsg("Image upload failed.");
    } finally {
      e.target.value = "";
    }
  };

  const handleBulkImportSave = async () => {
    if (bulkItems.length === 0) return;

    const getImgs = (txt: string) =>
      txt
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => /^https?:\/\//i.test(l));

    const invalid = bulkItems.find(
      (it) =>
        !it.title.trim() ||
        !(parseInt(it.discounted_price, 10) > 0) ||
        getImgs(it.image_urls_text).length === 0 ||
        !it.wishlink_url.trim()
    );
    if (invalid) {
      setBulkMsg(
        "Every row needs a Title, Discounted Price, at least 1 Image URL, and Affiliate URL before importing."
      );
      return;
    }

    setBulkImporting(true);
    setBulkMsg(null);

    try {
      const payloads = bulkItems.map((it) => {
        const disc = parseInt(it.discounted_price, 10) || 0;
        const origRaw = parseInt(it.original_price, 10) || 0;
        const orig = origRaw >= disc ? origRaw : disc;
        const imgs = getImgs(it.image_urls_text);
        const highlights = it.highlights_text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);

        return {
          product_code: it.product_code.trim().toUpperCase(),
          product_type: "affiliate" as const,
          platform: it.platform,
          title: it.title.trim(),
          caption: it.caption.trim() || null,
          description: it.description.trim() || null,
          category: it.category || bulkDefaultCategory,
          sub_category: it.sub_category.trim() || null,
          gender: it.gender || "Unisex",
          fit_type: it.fit_type || "Regular",
          occasion: it.occasion || "Casual",
          fabric: it.fabric.trim() || null,
          color_tag: it.color_tag.trim() || null,
          care_instructions: it.care_instructions.trim() || null,
          shipping_note: it.shipping_note.trim() || null,
          highlights,
          original_price: orig,
          discounted_price: disc,
          image_urls: imgs,
          sizes: it.sizes.length > 0 ? it.sizes : ["S", "M", "L", "XL"],
          affiliate_url: it.wishlink_url.trim(),
          is_featured: it.is_featured,
          is_new_drop: it.is_new_drop,
          tryon_enabled: it.tryon_enabled,
          is_active: it.is_active,
        };
      });

      const { error } = await supabase.from("products").insert(payloads);
      if (error) throw error;

      const count = payloads.length;
      setBulkItems([]);
      setBulkDirectUrlsText("");
      setBulkWishlinkUrlsText("");
      await loadAllData();
      setBulkMsg(`Imported ${count} product${count === 1 ? "" : "s"} to Zérise!`);
    } catch (err) {
      setBulkMsg(err instanceof Error ? err.message : "Batch import failed.");
    } finally {
      setBulkImporting(false);
    }
  };

  const handleIncrementVerifiedPurchase = async (prof: ProfileRow) => {
    await supabase
      .from("profiles")
      .update({ verified_purchases: prof.verified_purchases + 1 })
      .eq("id", prof.id);
    await loadAllData();
  };

  const handleUploadHeroVideo = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    setVideoMsg("Uploading video directly to Supabase Storage...");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const filePath = `hero-intro-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          contentType: file.type || "video/mp4",
          cacheControl: "31536000",
          upsert: true,
        });

      if (uploadErr) {
        setVideoMsg(uploadErr.message);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("product-images").getPublicUrl(filePath);

      const { error: dbErr } = await supabase
        .from("site_settings")
        .update({ hero_video_url: publicUrl })
        .eq("id", 1);

      if (dbErr) {
        setVideoMsg(dbErr.message);
      } else {
        setSettings((prev) => ({ ...prev, hero_video_url: publicUrl }));
        setVideoMsg("Intro video uploaded & live on Style Never Stops!");
      }
    } catch {
      setVideoMsg("Video upload failed. Please try again.");
    } finally {
      setUploadingVideo(false);
      e.target.value = "";
    }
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
        hero_video_url: settings.hero_video_url ?? null,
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
      if (
        catalogCategoryFilter !== "All" &&
        p.category !== catalogCategoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.product_code.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q)
      );
    });
  }, [products, catalogSearch, catalogFilter, catalogCategoryFilter]);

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
    const activeCount = products.filter((p) => p.is_active).length;

    const topProducts = [...products]
      .sort(
        (a, b) =>
          (b.buy_clicks || 0) +
          (b.tryon_count || 0) -
          ((a.buy_clicks || 0) + (a.tryon_count || 0))
      )
      .slice(0, 6);

    return {
      loggedInToday,
      totalRegistered: profiles.length,
      whatsappClicks,
      affiliateClicks,
      activeCount,
      topProducts,
    };
  }, [profiles, products, todayDate]);

  // Gold SVG curve points from real top products
  const chartPoints = useMemo(() => {
    const vals = analytics.topProducts.map(
      (p) => (p.buy_clicks || 0) + (p.tryon_count || 0)
    );
    if (vals.length === 0) return "";
    const maxVal = Math.max(...vals, 1);
    return vals
      .map((v, i) => {
        const x = vals.length === 1 ? 150 : (i / (vals.length - 1)) * 300;
        const y = 72 - (v / maxVal) * 58;
        return `${x},${y}`;
      })
      .join(" ");
  }, [analytics.topProducts]);

  if (authLoading) {
    return <BrandLoader />;
  }

  if (!userEmail) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-14 sm:px-6">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-[#D4AF37]" />
          <h1 className="text-3xl font-light tracking-tight text-[var(--fg)]">
            Zérise Studio Vault
          </h1>
        </div>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Locked exclusively to authorized Zérise founder accounts.
        </p>

        <div className="liquid-glass mt-7 rounded-3xl p-6">
          <GoogleSignInButton
            fallbackRedirectPath="/zr-studio-vault"
            label="Admin Sign In with Google"
            onSuccess={async () => {
              const {
                data: { user },
              } = await supabase.auth.getUser();
              const email = user?.email ?? null;
              if (email && ADMIN_EMAILS.includes(email.toLowerCase())) {
                setUserEmail(email);
                await loadAllData();
              } else {
                router.replace("/");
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
                className="min-h-[46px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3.5 text-sm text-[var(--fg)] focus:outline-none"
              />
              <TactileButton
                type="submit"
                className="min-h-[46px] w-full rounded-full border border-[var(--border)] bg-[var(--bg)]/70 px-4 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)] hover:border-[#D4AF37]"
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
                placeholder="Enter 8-digit code"
                className="min-h-[46px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-center font-mono text-sm tracking-[0.25em] text-[var(--fg)] focus:outline-none"
              />
              <TactileButton
                type="submit"
                className="min-h-[46px] w-full rounded-full bg-[var(--fg)] px-4 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
              >
                Unlock Vault
              </TactileButton>
            </form>
          )}

          {authMsg && (
            <p className="mt-4 text-xs text-[var(--muted)]">{authMsg}</p>
          )}
        </div>
      </main>
    );
  }

  if (!isAdmin) return null;

  return (
    <main className="mx-auto w-full max-w-[1280px] px-3 pb-28 pt-6 sm:px-6 sm:pb-16">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-light tracking-tight text-[var(--fg)]">
          Zérise Studio Vault
        </h1>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-[var(--muted)] sm:inline">
            {userEmail}
          </span>
          <TactileButton
            type="button"
            onClick={handleSignOut}
            className="liquid-glass flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[11px] uppercase tracking-wider text-[var(--fg)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Exit</span>
          </TactileButton>
        </div>
      </div>

      {/* Desktop Tabs */}
      <div className="mb-7 hidden flex-wrap gap-2.5 sm:flex">
        {(
          [
            { id: "analytics", label: "01 • Performance", icon: BarChart3 },
            { id: "products", label: "02 • Product Studio", icon: Package },
            { id: "bulk_import", label: "03 • Bulk Import", icon: Layers },
            { id: "live_sales", label: "04 • Live Sales", icon: Flame },
            { id: "hangings", label: "05 • Event Hangings", icon: Star },
            { id: "banners", label: "06 • Banners", icon: ImageIcon },
            { id: "settings", label: "07 • Global Settings", icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <TactileButton
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs font-semibold uppercase tracking-[0.16em] ${
                active
                  ? "bg-[#D4AF37] text-[#0A0A0A]"
                  : "liquid-glass text-[var(--fg)] hover:border-[#D4AF37]"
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
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 sm:gap-4">
            {[
              { label: "Logged In Today", value: analytics.loggedInToday },
              { label: "Registered Users", value: analytics.totalRegistered },
              {
                label: "Try-Ons Today / Cap",
                value: `${settings.global_tryons_today} / ${settings.global_daily_tryon_cap}`,
              },
              { label: "Affiliate Clicks", value: analytics.affiliateClicks },
              { label: "WhatsApp Inquiries", value: analytics.whatsappClicks },
              { label: "Active Real Products", value: analytics.activeCount },
            ].map((stat) => (
              <div key={stat.label} className="liquid-glass rounded-2xl p-4 sm:p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                  {stat.label}
                </p>
                <p className="mt-2 text-2xl font-light text-[var(--fg)]">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Gold Engagement Curve + Top Products */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="liquid-glass rounded-3xl p-5 lg:col-span-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                Real Engagement Curve
              </p>
              <h2 className="mt-1 text-sm font-medium text-[var(--fg)]">
                Clicks &amp; Try-Ons Across Top Drops
              </h2>
              {chartPoints ? (
                <svg
                  viewBox="0 0 300 80"
                  className="mt-4 h-24 w-full overflow-visible"
                >
                  <polyline
                    fill="none"
                    stroke="#D4AF37"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={chartPoints}
                  />
                </svg>
              ) : (
                <p className="mt-8 text-xs text-[var(--muted)]">
                  No real product interactions yet.
                </p>
              )}
            </section>

            <section className="liquid-glass rounded-3xl p-5 lg:col-span-7">
              <h2 className="text-sm font-medium text-[var(--fg)]">
                Top-Performing Products
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                      <th className="py-2 pr-3">Code</th>
                      <th className="py-2 px-3">Title</th>
                      <th className="py-2 px-3">Clicks</th>
                      <th className="py-2 pl-3">Try-Ons</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.topProducts.map((tp) => (
                      <tr key={tp.id} className="border-b border-[var(--border)]">
                        <td className="py-2 pr-3 font-mono font-semibold text-[#D4AF37]">
                          {tp.product_code}
                        </td>
                        <td className="py-2 px-3 text-[var(--fg)]">{tp.title}</td>
                        <td className="py-2 px-3 text-[var(--fg)]">
                          {tp.buy_clicks || 0}
                        </td>
                        <td className="py-2 pl-3 text-[var(--fg)]">
                          {tp.tryon_count || 0}
                        </td>
                      </tr>
                    ))}
                    {analytics.topProducts.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-[var(--muted)]">
                          No real products yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Referral Leaderboard & Verified Purchases */}
          <section className="liquid-glass rounded-3xl p-5 sm:p-6">
            <h2 className="text-sm font-medium text-[var(--fg)]">
              Referral Leaderboard &amp; Verified Purchases
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Referrals</th>
                    <th className="py-2.5 px-3">Claimed +5</th>
                    <th className="py-2.5 px-3">Verified</th>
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
                      <td className="py-2.5 px-3 text-[#D4AF37]">
                        {p.referral_count}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--muted)]">
                        {p.referral_claimed ? "Yes" : "No"}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--fg)]">
                        {p.verified_purchases} / 2
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <TactileButton
                          type="button"
                          onClick={() => handleIncrementVerifiedPurchase(p)}
                          className="min-h-[36px] rounded-full border border-[var(--border)] px-3 text-[10px] uppercase tracking-wider text-[var(--fg)] hover:border-[#D4AF37]"
                        >
                          +1 Sale
                        </TactileButton>
                      </td>
                    </tr>
                  ))}
                  {profiles.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[var(--muted)]">
                        No registered users yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 02: PRODUCT MANAGER */}
      {activeTab === "products" && (
        <div className="space-y-8">
          <form
            onSubmit={handleSaveProduct}
            className="liquid-glass rounded-3xl p-4 sm:p-6"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div className="flex flex-wrap gap-2">
                <TactileButton
                  type="button"
                  onClick={() => setProductType("affiliate")}
                  className={`min-h-[44px] rounded-full px-4 text-xs font-semibold uppercase tracking-[0.14em] ${
                    productType === "affiliate"
                      ? "bg-[var(--fg)] text-[var(--bg)]"
                      : "border border-[var(--border)] text-[var(--fg)]"
                  }`}
                >
                  + Curated Pick (Myntra/Meesho)
                </TactileButton>
                <TactileButton
                  type="button"
                  onClick={() => setProductType("resell")}
                  className={`min-h-[44px] rounded-full px-4 text-xs font-semibold uppercase tracking-[0.14em] ${
                    productType === "resell"
                      ? "bg-[#D4AF37] text-[#0A0A0A]"
                      : "border border-[var(--border)] text-[var(--fg)]"
                  }`}
                >
                  + Zérise Product (Resell)
                </TactileButton>
              </div>

              {editingId && (
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="text-xs uppercase tracking-wider text-[#D4AF37] underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* 1. Brand Code */}
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Brand Code (ZR-XXX)
                </label>
                <input
                  type="text"
                  required
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value.toUpperCase())}
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 font-mono text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* 4. Category Label */}
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Category Label
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/80 px-3 text-sm text-[var(--fg)] focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* 5. Sub-Category */}
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Sub-Category / Style Tag
                </label>
                <input
                  type="text"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  placeholder="e.g. Linen Resort Shirt"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* 2. Product Title */}
              <div className="md:col-span-2">
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Structured Double-Breasted Blazer"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* 3. Short Caption */}
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Short Caption / Tagline
                </label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Heavyweight tailored drop"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* 6, 7, 10: Gender, Fit, Occasion */}
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/80 px-3 text-sm text-[var(--fg)] focus:outline-none"
                >
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Fit Type
                </label>
                <select
                  value={fitType}
                  onChange={(e) => setFitType(e.target.value)}
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/80 px-3 text-sm text-[var(--fg)] focus:outline-none"
                >
                  {FIT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Occasion / Style
                </label>
                <select
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/80 px-3 text-sm text-[var(--fg)] focus:outline-none"
                >
                  {OCCASION_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>

              {/* 8, 9, 11: Fabric, Color, Care */}
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Fabric / Material
                </label>
                <input
                  type="text"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  placeholder="100% Cotton, 240 GSM"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Primary Color
                </label>
                <input
                  type="text"
                  value={colorTag}
                  onChange={(e) => setColorTag(e.target.value)}
                  placeholder="Obsidian Black"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Care Instructions
                </label>
                <input
                  type="text"
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  placeholder="Cold gentle wash"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* 14. Pricing */}
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Original Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="2999"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Discounted Price (₹) *{" "}
                  {liveDiscount > 0 && (
                    <span className="ml-1.5 rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-bold text-[#0A0A0A]">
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
                  placeholder="1499"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Shipping / Delivery Note
                </label>
                <input
                  type="text"
                  value={shippingNote}
                  onChange={(e) => setShippingNote(e.target.value)}
                  placeholder="Ships in 48 hours"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* 15. Affiliate Platform & URL */}
              {productType === "affiliate" && (
                <>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                      Platform (Myntra / Meesho)
                    </label>
                    <div className="flex gap-2">
                      {(["myntra", "meesho"] as const).map((pl) => (
                        <TactileButton
                          key={pl}
                          type="button"
                          onClick={() => setPlatform(pl)}
                          className={`min-h-[44px] flex-1 rounded-full text-xs font-semibold uppercase tracking-[0.16em] ${
                            platform === pl
                              ? "bg-[var(--fg)] text-[var(--bg)]"
                              : "border border-[var(--border)] text-[var(--fg)]"
                          }`}
                        >
                          {pl}
                        </TactileButton>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                        Direct Product URL (Myntra / Meesho — Auto-Extract)
                      </label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="flex min-h-[44px] flex-1 items-center rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3">
                          <Link2 className="h-4 w-4 text-[var(--muted)]" />
                          <input
                            type="url"
                            value={directProductUrl}
                            onChange={(e) => setDirectProductUrl(e.target.value)}
                            placeholder="https://www.myntra.com/..."
                            className="w-full bg-transparent px-2.5 text-sm text-[var(--fg)] focus:outline-none"
                          />
                        </div>
                        <TactileButton
                          type="button"
                          disabled={extracting}
                          onClick={handleExtractFromUrl}
                          className="min-h-[44px] rounded-full border border-[#D4AF37] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF37]"
                        >
                          {extracting ? "Extracting..." : "Extract Details"}
                        </TactileButton>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                        Wishlink Affiliate URL (Saved on Product)
                      </label>
                      <div className="flex min-h-[44px] items-center rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3">
                        <Link2 className="h-4 w-4 text-[#D4AF37]" />
                        <input
                          type="url"
                          value={affiliateUrl}
                          onChange={(e) => setAffiliateUrl(e.target.value)}
                          placeholder="https://wishlink.com/..."
                          className="w-full bg-transparent px-2.5 text-sm text-[var(--fg)] focus:outline-none"
                        />
                      </div>
                    </div>

                    {extractMsg && (
                      <p className="text-xs text-[var(--muted)] sm:col-span-2">
                        {extractMsg}
                      </p>
                    )}
                  </div>
                </>
              )}

              {/* 12. Description & Highlights */}
              <div className="md:col-span-2">
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Full Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 py-2 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Key Highlights (1 per line)
                </label>
                <textarea
                  rows={2}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder={"Breathable weave\nDropped shoulder fit"}
                  className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 py-2 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              {/* 13. Available Sizes */}
              <div className="md:col-span-3">
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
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
                        className={`min-h-[44px] rounded-full px-4 text-xs font-medium ${
                          active
                            ? "bg-[var(--fg)] text-[var(--bg)]"
                            : "border border-[var(--border)] text-[var(--fg)]"
                        }`}
                      >
                        {s}
                      </TactileButton>
                    );
                  })}
                </div>
              </div>

              {/* 16. Flags */}
              <div className="md:col-span-3 flex flex-wrap gap-3">
                {(
                  [
                    { label: "Fire Icon", val: isFeatured, set: setIsFeatured },
                    { label: "New Arrival", val: isNewDrop, set: setIsNewDrop },
                    { label: "Try-On Enabled", val: tryonEnabled, set: setTryonEnabled },
                    { label: "Active", val: isActive, set: setIsActive },
                  ] as const
                ).map((flag) => (
                  <button
                    key={flag.label}
                    type="button"
                    onClick={() => flag.set(!flag.val)}
                    className={`min-h-[44px] rounded-full px-4 text-xs font-medium ${
                      flag.val
                        ? "bg-[#D4AF37] font-semibold text-[#0A0A0A]"
                        : "border border-[var(--border)] text-[var(--muted)]"
                    }`}
                  >
                    {flag.label}: {flag.val ? "ON" : "OFF"}
                  </button>
                ))}
              </div>

              {/* 17. Product Images (HD WebP Upload + URL Fallback) */}
              <div className="md:col-span-3 space-y-3 border-t border-[var(--border)] pt-4">
                <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Product Images (Upload Photos — Auto-Compressed HD WebP)
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg)]/60 px-4 py-6 text-center transition-colors hover:border-[#D4AF37]">
                  <Upload className="h-5 w-5 text-[#D4AF37]" />
                  <span className="mt-2 text-xs font-semibold text-[var(--fg)]">
                    {uploadingImages
                      ? "Compressing & Uploading..."
                      : "Tap to Upload Product Photos (Select Multiple)"}
                  </span>
                  <span className="mt-1 text-[11px] text-[var(--muted)]">
                    Auto-compressed to sharp HD WebP (~80 KB each) — fits thousands of photos free
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingImages}
                    onChange={handleUploadProductFiles}
                    className="hidden"
                  />
                </label>

                {uploadMsg && (
                  <p className="text-xs font-medium text-[#D4AF37]">{uploadMsg}</p>
                )}

                {imageUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {imageUrls.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 p-1.5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Preview ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="aspect-[4/5] w-full rounded-xl object-cover"
                        />
                        <div className="mt-1.5 flex items-center justify-between">
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => moveImage(idx, -1)}
                              className="p-1 text-[var(--muted)] hover:text-[var(--fg)]"
                              aria-label="Move earlier"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveImage(idx, 1)}
                              className="p-1 text-[var(--muted)] hover:text-[var(--fg)]"
                              aria-label="Move later"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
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

                <div className="flex flex-col gap-2 sm:flex-row">
                  <textarea
                    rows={2}
                    value={manualImageText}
                    onChange={(e) => setManualImageText(e.target.value)}
                    placeholder="Paste Direct Image URLs (one per line)..."
                    className="flex-1 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 py-2 font-mono text-xs text-[var(--fg)] focus:outline-none"
                  />
                  <TactileButton
                    type="button"
                    onClick={handleAddManualImages}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--border)] px-5 text-xs font-semibold uppercase tracking-wider text-[var(--fg)] hover:border-[#D4AF37]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add URLs</span>
                  </TactileButton>
                </div>
              </div>

              {/* Color Variations Builder */}
              <div className="md:col-span-3 space-y-3 border-t border-[var(--border)] pt-4">
                <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Color Variations (Optional — Switchable Swatches on Product Page)
                </label>

                {colorVariants.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {colorVariants.map((cv, idx) => (
                      <div
                        key={`${cv.name}-${idx}`}
                        className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-white/80 px-3 py-1.5 text-xs"
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: cv.hex }}
                        />
                        <span className="font-medium text-[var(--fg)]">
                          {cv.name}
                          {cv.discounted_price ? ` · ₹${cv.discounted_price.toLocaleString("en-IN")}` : ""}
                          {` (${cv.image_urls.length} imgs)`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setColorVariants((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-[var(--muted)] hover:text-[#D4AF37]"
                          aria-label={`Remove ${cv.name}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <input
                    type="text"
                    value={variantName}
                    onChange={(e) => setVariantName(e.target.value)}
                    placeholder="Color name (e.g. Olive)"
                    className="min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-xs text-[var(--fg)] sm:col-span-4"
                  />
                  <div className="flex min-h-[44px] items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 sm:col-span-2">
                    <input
                      type="color"
                      value={variantHex}
                      onChange={(e) => setVariantHex(e.target.value)}
                      aria-label="Color swatch"
                      className="h-6 w-6 cursor-pointer border-0 bg-transparent"
                    />
                    <span className="font-mono text-[11px] text-[var(--muted)]">
                      {variantHex}
                    </span>
                  </div>
                  <input
                    type="number"
                    value={variantOriginalPrice}
                    onChange={(e) => setVariantOriginalPrice(e.target.value)}
                    placeholder="Original Price (₹)"
                    className="min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-xs text-[var(--fg)] sm:col-span-3"
                  />
                  <input
                    type="number"
                    value={variantDiscountedPrice}
                    onChange={(e) => setVariantDiscountedPrice(e.target.value)}
                    placeholder="Discounted Price (₹)"
                    className="min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-xs text-[var(--fg)] sm:col-span-3"
                  />
                </div>

                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[#D4AF37]/70 bg-[#D4AF37]/10 px-3 text-xs font-semibold text-[var(--fg)] hover:bg-[#D4AF37]/20 sm:col-span-4">
                    <Upload className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>
                      {uploadingVariantImages
                        ? "Uploading..."
                        : "Upload Variant Images"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingVariantImages}
                      onChange={handleUploadVariantFiles}
                      className="hidden"
                    />
                  </label>
                  <textarea
                    rows={2}
                    value={variantImagesText}
                    onChange={(e) => setVariantImagesText(e.target.value)}
                    placeholder="Uploaded image URLs appear here (or paste URLs, 1 per line)"
                    className="min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 py-2 font-mono text-xs text-[var(--fg)] sm:col-span-6"
                  />
                  <TactileButton
                    type="button"
                    onClick={handleAddColorVariant}
                    className="min-h-[44px] rounded-full border border-[var(--border)] px-4 text-xs font-semibold uppercase tracking-wider text-[var(--fg)] hover:border-[#D4AF37] sm:col-span-2"
                  >
                    + Add Color
                  </TactileButton>
                </div>
                {variantUploadMsg && (
                  <p className="mt-1.5 text-[11px] text-[#D4AF37]">
                    {variantUploadMsg}
                  </p>
                )}
              </div>
            </div>

            {/* Complete the Fit (Pair With) Multi-Select Picker */}
            <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/40 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Complete the Fit (Pair With ZR-XXX)
                </label>
                {pairWithCodes.length > 0 && (
                  <span className="text-[11px] font-medium text-[#D4AF37]">
                    {pairWithCodes.length} selected
                  </span>
                )}
              </div>

              {pairWithCodes.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {pairWithCodes.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() =>
                        setPairWithCodes((prev) =>
                          prev.filter((c) => c !== code)
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0A0A0A]"
                    >
                      <span>{code}</span>
                      <X className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              )}

              <input
                type="text"
                value={pairSearch}
                onChange={(e) => setPairSearch(e.target.value)}
                placeholder="Search ZR-XXX or product title to pair..."
                className="mb-2.5 min-h-[40px] w-full rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-xs text-[var(--fg)] focus:outline-none focus:border-[#D4AF37]"
              />

              <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
                {products
                  .filter((cand) => {
                    if (cand.id === editingId) return false;
                    const q = pairSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      cand.product_code.toLowerCase().includes(q) ||
                      cand.title.toLowerCase().includes(q)
                    );
                  })
                  .slice(0, 20)
                  .map((cand) => {
                    const selected = pairWithCodes.includes(cand.product_code);
                    return (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() =>
                          setPairWithCodes((prev) =>
                            selected
                              ? prev.filter((c) => c !== cand.product_code)
                              : [...prev, cand.product_code]
                          )
                        }
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                          selected
                            ? "border border-[#D4AF37] bg-[#D4AF37]/15 text-[var(--fg)]"
                            : "border border-transparent hover:bg-black/5 text-[var(--muted)]"
                        }`}
                      >
                        <span className="truncate">
                          <strong className="font-mono text-[#D4AF37]">
                            {cand.product_code}
                          </strong>{" "}
                          — {cand.title}
                        </span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <TactileButton
                type="submit"
                disabled={savingProduct}
                className="min-h-[48px] rounded-full bg-[var(--fg)] px-7 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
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

          {/* Link Health Summary Card (Smart Link & Stock Auto-Guard) */}
          <section className="liquid-glass rounded-3xl p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-medium text-[var(--fg)]">
                  <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
                  <span>Link Health Auto-Guard</span>
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 font-medium text-emerald-700">
                    Healthy:{" "}
                    {
                      products.filter(
                        (p) => !p.link_status || p.link_status === "healthy"
                      ).length
                    }
                  </span>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-1 font-medium text-amber-700">
                    Check Needed:{" "}
                    {
                      products.filter((p) => p.link_status === "check_needed")
                        .length
                    }
                  </span>
                  <span className="rounded-full bg-red-500/15 px-2.5 py-1 font-medium text-red-700">
                    Broken:{" "}
                    {products.filter((p) => p.link_status === "broken").length}
                  </span>
                </div>
              </div>

              <TactileButton
                type="button"
                onClick={handleVerifyAllLinks}
                disabled={verifyingLinks}
                className="flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--fg)] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--bg)]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${verifyingLinks ? "animate-spin" : ""}`}
                />
                <span>
                  {verifyingLinks ? "Verifying..." : "Verify All Links"}
                </span>
              </TactileButton>
            </div>
            {verifyMsg && (
              <p className="mt-3 text-xs font-medium text-[#D4AF37]">
                {verifyMsg}
              </p>
            )}
          </section>

          {/* Searchable Catalog Table */}
          <section className="liquid-glass rounded-3xl p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-[var(--fg)]">
                Catalog ({filteredCatalog.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex min-h-[44px] items-center rounded-full border border-[var(--border)] bg-[var(--bg)]/60 px-3.5">
                  <Search className="h-3.5 w-3.5 text-[var(--muted)]" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search ZR-XXX or title..."
                    className="ml-2 bg-transparent text-xs text-[var(--fg)] focus:outline-none"
                  />
                </div>
                <select
                  value={catalogCategoryFilter}
                  onChange={(e) => setCatalogCategoryFilter(e.target.value)}
                  className="min-h-[44px] rounded-full border border-[var(--border)] bg-[var(--bg)]/80 px-3 text-xs text-[var(--fg)]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {(["all", "affiliate", "resell"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCatalogFilter(f)}
                    className={`min-h-[44px] rounded-full px-3.5 text-[10px] font-semibold uppercase tracking-wider ${
                      catalogFilter === f
                        ? "bg-[#D4AF37] text-[#0A0A0A]"
                        : "border border-[var(--border)] text-[var(--muted)]"
                    }`}
                  >
                    {f === "all"
                      ? "All"
                      : f === "affiliate"
                      ? "Curated"
                      : "Zérise"}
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
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Price</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCatalog.map((p) => (
                    <tr key={p.id} className="border-b border-[var(--border)]">
                      <td className="py-2.5 pr-3 font-mono font-semibold text-[#D4AF37]">
                        {p.product_code}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--fg)]">{p.title}</td>
                      <td className="py-2.5 px-3 text-[var(--muted)]">
                        {p.category}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--fg)]">
                        ₹{p.discounted_price.toLocaleString("en-IN")}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col gap-1">
                          <span
                            className={
                              p.is_active ? "text-[#D4AF37]" : "text-[var(--muted)]"
                            }
                          >
                            {p.is_active ? "Active" : "Hidden"}
                          </span>
                          {p.affiliate_url && (
                            <span
                              className={`inline-block w-fit rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                p.link_status === "broken"
                                  ? "bg-red-500/15 text-red-700"
                                  : p.link_status === "check_needed"
                                  ? "bg-amber-500/15 text-amber-700"
                                  : "bg-emerald-500/15 text-emerald-700"
                              }`}
                            >
                              {p.link_status === "broken"
                                ? "Broken"
                                : p.link_status === "check_needed"
                                ? "Check Needed"
                                : "Healthy"}
                            </span>
                          )}
                          {p.last_checked_at && (
                            <span className="text-[10px] text-[var(--muted)]">
                              {new Date(p.last_checked_at).toLocaleDateString("en-IN")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 pl-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {p.affiliate_url && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOverrideProductLink(p, "healthy")}
                                className="rounded-full border border-emerald-500/30 px-2 py-1 text-[10px] font-medium text-emerald-700 hover:bg-emerald-500/10"
                              >
                                Mark Healthy
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOverrideProductLink(p, "broken")}
                                className="rounded-full border border-red-500/30 px-2 py-1 text-[10px] font-medium text-red-700 hover:bg-red-500/10"
                              >
                                Mark Broken
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleEditProduct(p)}
                            title="Edit"
                            className="p-2 text-[var(--muted)] hover:text-[var(--fg)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(p)}
                            title={p.is_active ? "Hide" : "Show"}
                            className="p-2 text-[var(--muted)] hover:text-[var(--fg)]"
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
                              className="p-2 text-[var(--muted)] hover:text-[var(--fg)]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            title="Delete"
                            className="p-2 text-[var(--muted)] hover:text-[#D4AF37]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredCatalog.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[var(--muted)]">
                        New real Zérise drops arriving soon.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 03: BULK WISHLINK IMPORTER */}
      {activeTab === "bulk_import" && (
        <div className="space-y-6">
          {/* Step A: Paired Paste Input Area */}
          <section className="liquid-glass rounded-3xl p-5 sm:p-7">
            <h2 className="text-base font-medium text-[var(--fg)]">
              Bulk Wishlink Importer
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Paste direct Myntra/Meesho URLs on the left to fetch details, and matching Wishlink URLs on the right in the exact same line order.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Direct Product URLs (Myntra / Meesho — one per line)
                </label>
                <textarea
                  rows={6}
                  value={bulkDirectUrlsText}
                  onChange={(e) => setBulkDirectUrlsText(e.target.value)}
                  placeholder={"https://www.myntra.com/...\nhttps://www.meesho.com/..."}
                  className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 p-3.5 font-mono text-xs text-[var(--fg)] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Wishlink Affiliate URLs (matching line order — one per line)
                </label>
                <textarea
                  rows={6}
                  value={bulkWishlinkUrlsText}
                  onChange={(e) => setBulkWishlinkUrlsText(e.target.value)}
                  placeholder={"https://wishlink.com/...\nhttps://wishlink.com/..."}
                  className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 p-3.5 font-mono text-xs text-[var(--fg)] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {/* Live Line-Count Matcher Indicator */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-white/60 px-4 py-2.5 text-xs">
              <span className="font-mono text-[var(--fg)]">
                Myntra/Meesho URLs:{" "}
                <strong className="text-[#D4AF37]">
                  {parsedDirectUrls.length}
                </strong>{" "}
                &nbsp;|&nbsp; Wishlink URLs:{" "}
                <strong className="text-[#D4AF37]">
                  {parsedWishlinkUrls.length}
                </strong>
              </span>
              {(parsedDirectUrls.length > 0 || parsedWishlinkUrls.length > 0) &&
                parsedDirectUrls.length !== parsedWishlinkUrls.length && (
                  <span className="text-[11px] font-medium text-amber-700">
                    Line counts don&rsquo;t match — make sure each Wishlink matches the same line number as its product link.
                  </span>
                )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Default Category
                </label>
                <select
                  value={bulkDefaultCategory}
                  onChange={(e) => setBulkDefaultCategory(e.target.value)}
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-xs text-[var(--fg)]"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Default Sale Tag (Optional)
                </label>
                <input
                  type="text"
                  value={bulkDefaultSaleTag}
                  onChange={(e) => setBulkDefaultSaleTag(e.target.value)}
                  placeholder="e.g. winter-sale"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-xs text-[var(--fg)]"
                />
              </div>
              <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3.5 text-xs font-medium text-[var(--fg)] sm:mt-5">
                <span>Active on Import</span>
                <input
                  type="checkbox"
                  checked={bulkDefaultActive}
                  onChange={(e) => setBulkDefaultActive(e.target.checked)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <TactileButton
                type="button"
                onClick={handleBulkFetch}
                disabled={bulkFetching || !bulkLinesMatch}
                className="min-h-[46px] rounded-full bg-[var(--fg)] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)] disabled:opacity-50"
              >
                {bulkFetching
                  ? bulkProgress || "Fetching..."
                  : "Fetch Product Details"}
              </TactileButton>
              {bulkMsg && (
                <span className="text-xs font-medium text-[#D4AF37]">
                  {bulkMsg}
                </span>
              )}
            </div>
          </section>

          {/* Step B & C: Interactive Preview & One-Click Save All */}
          {bulkItems.length > 0 && (
            <section className="liquid-glass rounded-3xl p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-medium text-[var(--fg)]">
                  Preview &amp; Quick-Edit ({bulkItems.length} item
                  {bulkItems.length === 1 ? "" : "s"})
                </h3>
                <TactileButton
                  type="button"
                  onClick={handleBulkImportSave}
                  disabled={bulkImporting}
                  className="min-h-[46px] rounded-full bg-[#D4AF37] px-6 text-xs font-bold uppercase tracking-[0.16em] text-[#0A0A0A]"
                >
                  {bulkImporting
                    ? "Importing..."
                    : `Import ${bulkItems.length} Product${
                        bulkItems.length === 1 ? "" : "s"
                      }`}
                </TactileButton>
              </div>

              <div className="space-y-4">
                {bulkItems.map((item, idx) => {
                  const updateItem = (patch: Partial<BulkDraftItem>) => {
                    setBulkItems((prev) =>
                      prev.map((row) =>
                        row.id === item.id ? { ...row, ...patch } : row
                      )
                    );
                  };
                  const firstImg = item.image_urls_text
                    .split(/\r?\n/)
                    .map((l) => l.trim())
                    .find((l) => /^https?:\/\//i.test(l));
                  const missingTitle = !item.title.trim();
                  const missingPrice = !(parseInt(item.discounted_price, 10) > 0);
                  const missingImg = !firstImg;

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[var(--border)] bg-white/75 p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#D4AF37]">
                            #{idx + 1} • {item.product_code}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              item.status === "success"
                                ? "bg-emerald-500/15 text-emerald-700"
                                : item.status === "partial"
                                ? "bg-amber-500/15 text-amber-700"
                                : "bg-red-500/15 text-red-700"
                            }`}
                          >
                            {item.status === "success"
                              ? "Fetched"
                              : item.status === "partial"
                              ? "Partial"
                              : "Needs Manual Info"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setBulkItems((prev) =>
                              prev.filter((r) => r.id !== item.id)
                            )
                          }
                          title="Remove item"
                          className="p-1.5 text-[var(--muted)] hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                        {/* Images + Upload */}
                        <div className="space-y-2 sm:col-span-4">
                          <div className="flex items-start gap-3">
                            <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-black/5">
                              {firstImg ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={firstImg}
                                  alt={item.title || "Preview"}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] text-[var(--muted)]">
                                  No Img
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-2">
                              <label className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D4AF37]/70 bg-[#D4AF37]/10 px-2.5 text-[11px] font-semibold text-[var(--fg)] hover:bg-[#D4AF37]/20">
                                <Upload className="h-3.5 w-3.5 text-[#D4AF37]" />
                                <span>Upload Images</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  onChange={(e) => handleBulkUploadImages(item.id, e)}
                                  className="hidden"
                                />
                              </label>
                              <textarea
                                rows={2}
                                value={item.image_urls_text}
                                onChange={(e) =>
                                  updateItem({ image_urls_text: e.target.value })
                                }
                                placeholder="Image URLs (1 per line)"
                                className={`w-full rounded-xl border bg-white p-2 font-mono text-[10px] text-[var(--fg)] ${
                                  missingImg
                                    ? "border-amber-500 ring-1 ring-amber-400/50"
                                    : "border-[var(--border)]"
                                }`}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Core + Full Product Fields */}
                        <div className="grid grid-cols-1 gap-2.5 sm:col-span-8 sm:grid-cols-12">
                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Code
                            </label>
                            <input
                              type="text"
                              value={item.product_code}
                              onChange={(e) =>
                                updateItem({ product_code: e.target.value })
                              }
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2.5 font-mono text-xs text-[var(--fg)]"
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Title *
                            </label>
                            <input
                              type="text"
                              value={item.title}
                              onChange={(e) => updateItem({ title: e.target.value })}
                              placeholder="Product title"
                              className={`min-h-[38px] w-full rounded-xl border bg-white px-3 text-xs text-[var(--fg)] ${
                                missingTitle
                                  ? "border-amber-500 ring-1 ring-amber-400/50"
                                  : "border-[var(--border)]"
                              }`}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Price (₹) *
                            </label>
                            <input
                              type="number"
                              value={item.discounted_price}
                              onChange={(e) =>
                                updateItem({ discounted_price: e.target.value })
                              }
                              placeholder="999"
                              className={`min-h-[38px] w-full rounded-xl border bg-white px-2.5 text-xs text-[var(--fg)] ${
                                missingPrice
                                  ? "border-amber-500 ring-1 ring-amber-400/50"
                                  : "border-[var(--border)]"
                              }`}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Actual (₹)
                            </label>
                            <input
                              type="number"
                              value={item.original_price}
                              onChange={(e) =>
                                updateItem({ original_price: e.target.value })
                              }
                              placeholder="1999"
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2.5 text-xs text-[var(--fg)]"
                            />
                          </div>

                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Platform
                            </label>
                            <select
                              value={item.platform}
                              onChange={(e) =>
                                updateItem({
                                  platform: e.target.value as AffiliatePlatform,
                                })
                              }
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2 text-xs text-[var(--fg)]"
                            >
                              <option value="myntra">Myntra</option>
                              <option value="meesho">Meesho</option>
                            </select>
                          </div>
                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Category
                            </label>
                            <select
                              value={item.category}
                              onChange={(e) =>
                                updateItem({ category: e.target.value })
                              }
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2 text-xs text-[var(--fg)]"
                            >
                              {CATEGORY_OPTIONS.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Sub-Category / Tag
                            </label>
                            <input
                              type="text"
                              value={item.sub_category}
                              onChange={(e) =>
                                updateItem({ sub_category: e.target.value })
                              }
                              placeholder="Optional"
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2.5 text-xs text-[var(--fg)]"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Gender
                            </label>
                            <select
                              value={item.gender}
                              onChange={(e) =>
                                updateItem({ gender: e.target.value })
                              }
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2 text-xs text-[var(--fg)]"
                            >
                              {GENDER_OPTIONS.map((g) => (
                                <option key={g} value={g}>
                                  {g}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Fit Type
                            </label>
                            <select
                              value={item.fit_type}
                              onChange={(e) =>
                                updateItem({ fit_type: e.target.value })
                              }
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2 text-xs text-[var(--fg)]"
                            >
                              {FIT_OPTIONS.map((f) => (
                                <option key={f} value={f}>
                                  {f}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Occasion
                            </label>
                            <select
                              value={item.occasion}
                              onChange={(e) =>
                                updateItem({ occasion: e.target.value })
                              }
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2 text-xs text-[var(--fg)]"
                            >
                              {OCCASION_OPTIONS.map((o) => (
                                <option key={o} value={o}>
                                  {o}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Fabric
                            </label>
                            <input
                              type="text"
                              value={item.fabric}
                              onChange={(e) =>
                                updateItem({ fabric: e.target.value })
                              }
                              placeholder="100% Cotton"
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2.5 text-xs text-[var(--fg)]"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Color
                            </label>
                            <input
                              type="text"
                              value={item.color_tag}
                              onChange={(e) =>
                                updateItem({ color_tag: e.target.value })
                              }
                              placeholder="Black"
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2.5 text-xs text-[var(--fg)]"
                            />
                          </div>

                          <div className="sm:col-span-6">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Caption
                            </label>
                            <input
                              type="text"
                              value={item.caption}
                              onChange={(e) =>
                                updateItem({ caption: e.target.value })
                              }
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2.5 text-xs text-[var(--fg)]"
                            />
                          </div>
                          <div className="sm:col-span-6">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Wishlink Affiliate URL (Locked)
                            </label>
                            <input
                              type="text"
                              readOnly
                              value={item.wishlink_url}
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-black/5 px-2.5 font-mono text-[10px] text-[var(--muted)]"
                            />
                          </div>

                          <div className="sm:col-span-6">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Care Instructions
                            </label>
                            <input
                              type="text"
                              value={item.care_instructions}
                              onChange={(e) =>
                                updateItem({ care_instructions: e.target.value })
                              }
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2.5 text-xs text-[var(--fg)]"
                            />
                          </div>
                          <div className="sm:col-span-6">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Shipping Note
                            </label>
                            <input
                              type="text"
                              value={item.shipping_note}
                              onChange={(e) =>
                                updateItem({ shipping_note: e.target.value })
                              }
                              className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-white px-2.5 text-xs text-[var(--fg)]"
                            />
                          </div>

                          <div className="sm:col-span-6">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Description
                            </label>
                            <textarea
                              rows={2}
                              value={item.description}
                              onChange={(e) =>
                                updateItem({ description: e.target.value })
                              }
                              className="w-full rounded-xl border border-[var(--border)] bg-white p-2 text-xs text-[var(--fg)]"
                            />
                          </div>
                          <div className="sm:col-span-6">
                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Highlights (1 per line)
                            </label>
                            <textarea
                              rows={2}
                              value={item.highlights_text}
                              onChange={(e) =>
                                updateItem({ highlights_text: e.target.value })
                              }
                              className="w-full rounded-xl border border-[var(--border)] bg-white p-2 text-xs text-[var(--fg)]"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 sm:col-span-12">
                            <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                              Sizes:
                            </span>
                            {ALL_SIZES.map((sz) => {
                              const active = item.sizes.includes(sz);
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  onClick={() =>
                                    updateItem({
                                      sizes: active
                                        ? item.sizes.filter((s) => s !== sz)
                                        : [...item.sizes, sz],
                                    })
                                  }
                                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                    active
                                      ? "bg-[var(--fg)] text-[var(--bg)]"
                                      : "border border-[var(--border)] text-[var(--muted)]"
                                  }`}
                                >
                                  {sz}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex flex-wrap gap-3 pt-1 sm:col-span-12">
                            {(
                              [
                                {
                                  label: "Fire Icon",
                                  val: item.is_featured,
                                  key: "is_featured",
                                },
                                {
                                  label: "New Arrival",
                                  val: item.is_new_drop,
                                  key: "is_new_drop",
                                },
                                {
                                  label: "Try-On Enabled",
                                  val: item.tryon_enabled,
                                  key: "tryon_enabled",
                                },
                                {
                                  label: "Active",
                                  val: item.is_active,
                                  key: "is_active",
                                },
                              ] as const
                            ).map((t) => (
                              <label
                                key={t.key}
                                className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--fg)]"
                              >
                                <input
                                  type="checkbox"
                                  checked={t.val}
                                  onChange={(e) =>
                                    updateItem({ [t.key]: e.target.checked })
                                  }
                                  className="h-3.5 w-3.5 accent-[#D4AF37]"
                                />
                                <span>{t.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 04: LIVE SALES */}
      {activeTab === "live_sales" && (
        <div className="space-y-8">
          <form
            onSubmit={handleSaveSale}
            className="liquid-glass rounded-3xl p-5 sm:p-7"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-medium text-[var(--fg)]">
                  {saleEditingId
                    ? "Edit Live Sale Banner"
                    : "+ Add Live Sale Banner"}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Shown on the homepage right below the category strip.
                </p>
              </div>
              {saleEditingId && (
                <TactileButton
                  type="button"
                  onClick={resetSaleForm}
                  className="liquid-glass rounded-full px-4 py-2 text-xs text-[var(--muted)]"
                >
                  Cancel Edit
                </TactileButton>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Sale Title *
                </label>
                <input
                  type="text"
                  required
                  value={saleTitle}
                  onChange={(e) => setSaleTitle(e.target.value)}
                  placeholder="Myntra End of Reason Sale"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={saleSubtitle}
                  onChange={(e) => setSaleSubtitle(e.target.value)}
                  placeholder="Flat 50–70% off curated streetwear"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Platform *
                </label>
                <select
                  value={salePlatform}
                  onChange={(e) =>
                    setSalePlatform(e.target.value as AffiliatePlatform)
                  }
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)]"
                >
                  <option value="myntra">Myntra</option>
                  <option value="meesho">Meesho</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Badge Text
                </label>
                <input
                  type="text"
                  value={saleBadgeText}
                  onChange={(e) => setSaleBadgeText(e.target.value)}
                  placeholder="LIVE SALE"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Wishlink URL *
                </label>
                <input
                  type="url"
                  required
                  value={saleWishlinkUrl}
                  onChange={(e) => setSaleWishlinkUrl(e.target.value)}
                  placeholder="https://wishlink.com/..."
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 font-mono text-xs text-[var(--fg)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Banner Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={saleBannerUrl}
                  onChange={(e) => setSaleBannerUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 font-mono text-xs text-[var(--fg)]"
                />
              </div>
              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={saleSortOrder}
                    onChange={(e) => setSaleSortOrder(e.target.value)}
                    className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)]"
                  />
                </div>
                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-[var(--fg)]">
                  <input
                    type="checkbox"
                    checked={saleIsActive}
                    onChange={(e) => setSaleIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#D4AF37]"
                  />
                  <span>Active</span>
                </label>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <TactileButton
                type="submit"
                disabled={savingSale}
                className="min-h-[46px] rounded-full bg-[var(--fg)] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
              >
                {savingSale
                  ? "Saving..."
                  : saleEditingId
                  ? "Update Live Sale"
                  : "Publish Live Sale"}
              </TactileButton>
              {saleMsg && (
                <span className="text-xs text-[#D4AF37]">{saleMsg}</span>
              )}
            </div>
          </form>

          {/* Live Sales List */}
          <section className="liquid-glass rounded-3xl p-4 sm:p-6">
            <h3 className="mb-4 text-sm font-medium text-[var(--fg)]">
              Live Sale Banners ({liveSales.length})
            </h3>
            {liveSales.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--muted)]">
                No live sales added yet.
              </p>
            ) : (
              <div className="space-y-3">
                {liveSales.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-bold uppercase text-[#0A0A0A]">
                          {s.badge_text}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                          {s.platform}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            s.link_status === "broken"
                              ? "bg-red-500/15 text-red-700"
                              : s.link_status === "check_needed"
                              ? "bg-amber-500/15 text-amber-700"
                              : "bg-emerald-500/15 text-emerald-700"
                          }`}
                        >
                          {s.link_status || "healthy"}
                        </span>
                        <span className="text-[11px] font-semibold text-[#D4AF37]">
                          {s.click_count || 0} clicks
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-[var(--fg)]">
                        {s.title}
                      </p>
                      {s.last_checked_at && (
                        <p className="text-[10px] text-[var(--muted)]">
                          Last checked:{" "}
                          {new Date(s.last_checked_at).toLocaleString("en-IN")}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOverrideSaleLink(s, "healthy")}
                        className="rounded-full border border-emerald-500/30 px-2 py-1 text-[10px] font-medium text-emerald-700 hover:bg-emerald-500/10"
                      >
                        Mark Healthy
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOverrideSaleLink(s, "broken")}
                        className="rounded-full border border-red-500/30 px-2 py-1 text-[10px] font-medium text-red-700 hover:bg-red-500/10"
                      >
                        Mark Broken
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditSale(s)}
                        title="Edit"
                        className="p-2 text-[var(--muted)] hover:text-[var(--fg)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSaleActive(s)}
                        title={s.is_active ? "Hide" : "Show"}
                        className="p-2 text-[var(--muted)] hover:text-[var(--fg)]"
                      >
                        {s.is_active ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSale(s)}
                        title="Delete"
                        className="p-2 text-[var(--muted)] hover:text-[#D4AF37]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 04: EVENT HANGINGS */}
      {activeTab === "hangings" && (
        <div className="space-y-6">
          {/* Live Top-Bar Preview Strip */}
          <section className="liquid-glass rounded-3xl p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-medium text-[var(--fg)]">
                  Live Top-Bar Preview
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Exact preview of the top hanging shown on the homepage.
                </p>
              </div>
              <TactileButton
                type="button"
                onClick={handlePublishHanging}
                disabled={savingHanging}
                className="min-h-[44px] rounded-full bg-[var(--fg)] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bg)]"
              >
                {savingHanging ? "Publishing..." : "Publish Hanging"}
              </TactileButton>
            </div>

            <EventHangings
              previewMode
              preset={activeHanging}
              customText={customHangingText}
              customColors={customHangingColors}
              customStyle={customHangingStyle}
              showSnowfall={showSnowfall}
              show2027={show2027}
              showSantaHat={showSantaHat}
            />
            {activeHanging === "none" && !showSantaHat && !showSnowfall && !show2027 && (
              <p className="mt-2 text-center text-xs text-[var(--muted)]">
                Currently Off — select a preset, toggle individual effects, or build a custom event below.
              </p>
            )}
            {hangingMsg && (
              <p className="mt-2.5 text-xs font-medium text-[#D4AF37]">
                {hangingMsg}
              </p>
            )}
          </section>

          {/* Independent Toggles: Santa Hat, Snowfall, Hanging 2027 */}
          <section className="liquid-glass rounded-3xl p-5 sm:p-6">
            <h3 className="mb-1 text-sm font-medium text-[var(--fg)]">
              Independent Decoration Controls
            </h3>
            <p className="mb-3 text-xs text-[var(--muted)]">
              Turn on or off the Santa Hat, Snowfall, and 2027 Hangings separately — mix and match anytime.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  label: "Logo Santa Hat",
                  desc: "On top-right of zérise logo",
                  checked: showSantaHat,
                  onChange: (v: boolean) => setShowSantaHat(v),
                },
                {
                  label: "Snowfall Effect",
                  desc: "Corner-dense ice & snow",
                  checked: showSnowfall,
                  onChange: (v: boolean) => setShowSnowfall(v),
                },
                {
                  label: "Hanging 2027",
                  desc: "Gold swinging 2027 digits",
                  checked: show2027,
                  onChange: (v: boolean) => setShow2027(v),
                },
              ].map((ctrl) => (
                <label
                  key={ctrl.label}
                  className={`flex min-h-[60px] cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    ctrl.checked
                      ? "border-[#D4AF37] bg-[#D4AF37]/15"
                      : "border-[var(--border)] bg-white/60"
                  }`}
                >
                  <div>
                    <span className="block text-xs font-semibold text-[var(--fg)]">
                      {ctrl.label}
                    </span>
                    <span className="block text-[11px] text-[var(--muted)]">
                      {ctrl.desc}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={ctrl.checked}
                    onChange={(e) => {
                      ctrl.onChange(e.target.checked);
                      setHangingMsg(null);
                    }}
                    className="h-5 w-5 shrink-0 accent-[#D4AF37]"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Preset Template Grid */}
          <section className="liquid-glass rounded-3xl p-5 sm:p-6">
            <h3 className="mb-3 text-sm font-medium text-[var(--fg)]">
              Pre-Built Festive &amp; Sale Presets
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  { id: "none", label: "Off", desc: "No hanging" },
                  { id: "onam", label: "Onam", desc: "Marigold & kasavu" },
                  { id: "vishu", label: "Vishu", desc: "Kanikonna & bells" },
                  { id: "christmas", label: "Christmas", desc: "Pine & baubles" },
                  { id: "new_year", label: "New Year", desc: "2027, hat & snow" },
                  { id: "diwali", label: "Diwali", desc: "Glowing kandils" },
                  { id: "sale_flash", label: "Flash Sale", desc: "Swaying SALE tags" },
                  { id: "custom", label: "Custom", desc: "Your own builder" },
                ] as const
              ).map((item) => {
                const selected = activeHanging === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveHanging(item.id);
                      if (item.id === "none") {
                        setShowSantaHat(false);
                        setShowSnowfall(false);
                        setShow2027(false);
                      } else if (item.id === "new_year") {
                        setShowSantaHat(true);
                        setShowSnowfall(true);
                        setShow2027(true);
                      } else if (item.id === "christmas") {
                        setShowSantaHat(true);
                        setShowSnowfall(false);
                        setShow2027(false);
                      }
                      setHangingMsg(null);
                    }}
                    className={`flex min-h-[72px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? "border-[#D4AF37] bg-[#D4AF37]/15"
                        : "border-[var(--border)] bg-white/60 hover:border-[#D4AF37]/60"
                    }`}
                  >
                    <span className="text-xs font-semibold text-[var(--fg)]">
                      {item.label}
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">
                      {item.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Custom Event Builder Card */}
          <section className="liquid-glass rounded-3xl p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium text-[var(--fg)]">
                  Custom Event Builder
                </h3>
                <p className="text-xs text-[var(--muted)]">
                  Design your own hanging style, colors, and top banner text.
                </p>
              </div>
              <TactileButton
                type="button"
                onClick={handleRandomizeHanging}
                className="liquid-glass flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[var(--fg)] hover:border-[#D4AF37]"
              >
                <Shuffle className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Randomize</span>
              </TactileButton>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Custom Event Text (Optional)
                </label>
                <input
                  type="text"
                  value={customHangingText}
                  onChange={(e) => {
                    setCustomHangingText(e.target.value);
                    if (activeHanging !== "custom") setActiveHanging("custom");
                  }}
                  placeholder="e.g. Eid Mubarak • Festive Drops"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  Hanging Style
                </label>
                <select
                  value={customHangingStyle}
                  onChange={(e) => {
                    setCustomHangingStyle(e.target.value as CustomHangingStyle);
                    if (activeHanging !== "custom") setActiveHanging("custom");
                  }}
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3 text-sm text-[var(--fg)]"
                >
                  <option value="bunting">Bunting</option>
                  <option value="lanterns">Lanterns</option>
                  <option value="flowers">Flowers</option>
                  <option value="stars">Stars</option>
                  <option value="tags">Sale Tags</option>
                  <option value="baubles">Baubles</option>
                </select>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(["Primary", "Secondary", "Accent"] as const).map((lbl, idx) => (
                <div
                  key={lbl}
                  className="flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3"
                >
                  <span className="text-xs font-medium text-[var(--muted)]">
                    {lbl}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={customHangingColors[idx]}
                      onChange={(e) => {
                        const next: [string, string, string] = [
                          ...customHangingColors,
                        ] as [string, string, string];
                        next[idx] = e.target.value;
                        setCustomHangingColors(next);
                        if (activeHanging !== "custom") setActiveHanging("custom");
                      }}
                      aria-label={`${lbl} color`}
                      className="h-7 w-7 cursor-pointer border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs text-[var(--fg)]">
                      {customHangingColors[idx]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 05: GLOBAL SETTINGS */}
      {activeTab === "settings" && (
        <form
          onSubmit={handleSaveSettings}
          className="liquid-glass max-w-xl space-y-5 rounded-3xl p-6"
        >
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
              WhatsApp Number (Country Code + Digits)
            </label>
            <input
              type="text"
              required
              value={settings.whatsapp_number}
              onChange={(e) =>
                setSettings({ ...settings, whatsapp_number: e.target.value })
              }
              className="min-h-[46px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3.5 font-mono text-sm text-[var(--fg)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
              Global Daily Try-On Cap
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
              className="min-h-[46px] w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-3.5 text-sm text-[var(--fg)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-[var(--fg)]">
                Studio Fitting Room Status
              </p>
              <p className="text-[11px] text-[var(--muted)]">
                Toggle off for maintenance mode.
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
              className={`min-h-[44px] rounded-full px-5 text-xs font-semibold uppercase tracking-wider ${
                settings.is_tryon_enabled
                  ? "bg-[#D4AF37] text-[#0A0A0A]"
                  : "border border-[var(--border)] text-[var(--muted)]"
              }`}
            >
              {settings.is_tryon_enabled ? "Live" : "Paused"}
            </TactileButton>
          </div>

          {/* Style Never Stops Intro Video (Direct Mobile Upload up to 50MB) */}
          <div className="space-y-3 border-t border-[var(--border)] pt-4">
            <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
              &ldquo;Style Never Stops&rdquo; Intro Video (MP4 / MOV)
            </label>

            {settings.hero_video_url && (
              <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-white/80 px-4 py-2.5 text-xs">
                <span className="truncate font-mono text-[11px] text-[var(--fg)]">
                  Video active
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({ ...settings, hero_video_url: null })
                  }
                  className="ml-3 text-[11px] font-semibold text-[#D4AF37] underline"
                >
                  Remove Video
                </button>
              </div>
            )}

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg)]/60 px-4 py-5 text-center transition-colors hover:border-[#D4AF37]">
              <Upload className="h-5 w-5 text-[#D4AF37]" />
              <span className="mt-2 text-xs font-semibold text-[var(--fg)]">
                {uploadingVideo
                  ? "Uploading Video..."
                  : "Tap to Upload Intro Video from Phone"}
              </span>
              <span className="mt-1 text-[11px] text-[var(--muted)]">
                Uploads directly to Supabase Storage (MP4 / MOV, up to 50 MB)
              </span>
              <input
                type="file"
                accept="video/*"
                disabled={uploadingVideo}
                onChange={handleUploadHeroVideo}
                className="hidden"
              />
            </label>

            {videoMsg && (
              <p className="text-xs font-medium text-[#D4AF37]">{videoMsg}</p>
            )}
          </div>

          <div className="flex items-center gap-4">
            <TactileButton
              type="submit"
              disabled={savingSettings}
              className="min-h-[48px] rounded-full bg-[var(--fg)] px-7 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--bg)]"
            >
              {savingSettings ? "Saving..." : "Save Settings"}
            </TactileButton>
            {settingsMsg && (
              <span className="text-xs text-[#D4AF37]">{settingsMsg}</span>
            )}
          </div>
        </form>
      )}

      {activeTab === "banners" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddBanner}
            className="liquid-glass-card space-y-5 rounded-3xl p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[var(--fg)]">
                  Homepage Promo Banners
                </h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Upload 16:9 banners to the homepage carousel directly below
                  categories.
                </p>
              </div>
              {banners.length === 0 && (
                <TactileButton
                  type="button"
                  disabled={bannerSaving}
                  onClick={handleSeedDefaultBanners}
                  className="min-h-[40px] rounded-full bg-[#D4AF37] px-4 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0A0A0A]"
                >
                  Seed Default 4 Banners
                </TactileButton>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Banner Title (Admin Reference)
                </label>
                <input
                  type="text"
                  required
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  placeholder="e.g. Winter 27 Edit"
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-white/80 px-3.5 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Banner Image URL (or Upload Below)
                </label>
                <input
                  type="text"
                  required
                  value={bannerImageUrl}
                  onChange={(e) => setBannerImageUrl(e.target.value)}
                  placeholder="https://... or /banners/..."
                  className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-white/80 px-3.5 text-sm text-[var(--fg)] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg)]/60 px-4 py-4 text-center transition-colors hover:border-[#D4AF37]">
              <Upload className="h-5 w-5 text-[#D4AF37]" />
              <span className="mt-1.5 text-xs font-semibold text-[var(--fg)]">
                {bannerUploading
                  ? "Uploading to banners bucket..."
                  : "Tap to Upload Banner Image (16:9 PNG / JPG / WebP)"}
              </span>
              <input
                type="file"
                accept="image/*"
                disabled={bannerUploading}
                onChange={handleUploadBannerFile}
                className="hidden"
              />
            </label>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                CTA Destination Link
              </label>
              <input
                type="text"
                value={bannerCtaLink}
                onChange={(e) => setBannerCtaLink(e.target.value)}
                placeholder="/shop/all"
                className="min-h-[44px] w-full rounded-2xl border border-[var(--border)] bg-white/80 px-3.5 text-sm text-[var(--fg)] focus:outline-none"
              />
              <div className="mt-2.5 flex flex-wrap gap-2">
                {[
                  { label: "All Outfits (/shop/all)", value: "/shop/all" },
                  { label: "Wear It Out (/wear-it-out)", value: "/wear-it-out" },
                  { label: "Referrals (/referrals)", value: "/referrals" },
                  { label: "Under ₹999 (/under-999)", value: "/under-999" },
                  { label: "Custom URL", value: "https://" },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setBannerCtaLink(preset.value)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      bannerCtaLink === preset.value
                        ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[var(--fg)]"
                        : "border-black/10 bg-white/75 text-[var(--muted)] hover:border-[#D4AF37]"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <TactileButton
                type="submit"
                disabled={bannerSaving}
                className="flex min-h-[46px] items-center gap-2 rounded-full bg-[#0A0A0A] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white"
              >
                <Plus className="h-4 w-4" />
                <span>{bannerSaving ? "Adding..." : "Add Banner"}</span>
              </TactileButton>
              {bannerMsg && (
                <span className="text-xs font-medium text-[#D4AF37]">
                  {bannerMsg}
                </span>
              )}
            </div>
          </form>

          <div className="liquid-glass-card rounded-3xl p-6">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-[0.16em] text-[var(--fg)]">
              Active Banners ({banners.length})
            </h3>
            {banners.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                No custom banners in Supabase yet — the homepage is currently
                showing the 4 built-in default banners. Click &ldquo;Seed Default
                4 Banners&rdquo; above to manage or reorder them here.
              </p>
            ) : (
              <div className="space-y-3">
                {banners.map((b, idx) => (
                  <div
                    key={b.id}
                    className="flex flex-col gap-3 rounded-2xl border border-black/10 bg-white/75 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={b.image_url}
                        alt={b.title}
                        className="h-14 w-24 shrink-0 rounded-xl border border-black/10 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[var(--fg)]">
                          {b.title}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <input
                            type="text"
                            value={bannerLinkEdits[b.id] ?? b.cta_link}
                            onChange={(e) =>
                              setBannerLinkEdits((prev) => ({
                                ...prev,
                                [b.id]: e.target.value,
                              }))
                            }
                            className="h-8 w-44 rounded-lg border border-black/10 bg-white px-2 text-xs text-[var(--fg)] focus:outline-none sm:w-56"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveBannerLink(b)}
                            className="h-8 rounded-lg bg-[#0A0A0A] px-2.5 text-[10px] font-bold uppercase tracking-wider text-white"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleMoveBanner(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move up"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-[var(--fg)] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveBanner(idx, 1)}
                        disabled={idx === banners.length - 1}
                        aria-label="Move down"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-[var(--fg)] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBannerActive(b)}
                        className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold ${
                          b.is_active
                            ? "bg-[#D4AF37]/20 text-[#0A0A0A]"
                            : "bg-black/5 text-[var(--muted)]"
                        }`}
                      >
                        {b.is_active ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                        <span>{b.is_active ? "Active" : "Hidden"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBanner(b.id)}
                        aria-label="Delete banner"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-red-500/20 bg-red-50 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Admin Navigation"
        className="liquid-glass pb-safe fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t px-2 pt-2 sm:hidden"
      >
        {(
          [
            { id: "analytics", label: "Analytics", icon: BarChart3 },
            { id: "products", label: "Products", icon: Package },
            { id: "bulk_import", label: "Bulk", icon: Layers },
            { id: "live_sales", label: "Sales", icon: Flame },
            { id: "hangings", label: "Hangings", icon: Star },
            { id: "banners", label: "Banners", icon: ImageIcon },
            { id: "settings", label: "Settings", icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-semibold uppercase tracking-wider ${
                active ? "text-[#D4AF37]" : "text-[var(--muted)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </main>
  );
}
