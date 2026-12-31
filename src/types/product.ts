export type ProductType = "affiliate" | "resell";
export type AffiliatePlatform = "myntra" | "meesho";

export const AUDIENCE_CATEGORIES = ["All", "Men", "Women", "Kids"] as const;

export const CATEGORIES = [
  "All",
  "Men",
  "Women",
  "Kids",
  "Shirts",
  "Tops",
  "T-Shirts",
  "Oversized Tees",
  "Kurtas",
  "Kurtis",
  "Dresses",
  "Sarees",
  "Lehengas",
  "Co-ords",
  "Jumpsuits",
  "Jeans",
  "Trousers",
  "Cargos",
  "Trackpants",
  "Shorts",
  "Skirts",
  "Jackets",
  "Blazers",
  "Hoodies",
  "Sweatshirts",
  "Sweaters",
  "Accessories",
] as const;

export type CategoryLabel = (typeof CATEGORIES)[number];

export const CATEGORY_IMAGES: Record<string, string> = {
  all: "/categories/all.png",
  men: "/categories/men.png",
  women: "/categories/women.png",
  kids: "/categories/kids.png",
  shirts: "/categories/shirts.png",
  tops: "/categories/tops.png",
  "t-shirts": "/categories/t-shirts.png",
  "oversized-tees": "/categories/oversized-tees.png",
  kurtas: "/categories/kurtas.png",
  kurtis: "/categories/kurtis.png",
  dresses: "/categories/dresses.png",
  sarees: "/categories/sarees.png",
  lehengas: "/categories/lehengas.png",
  "co-ords": "/categories/co-ords.png",
  jumpsuits: "/categories/jumpsuits.png",
  jeans: "/categories/jeans.png",
  trousers: "/categories/trousers.png",
  cargos: "/categories/cargos.png",
  trackpants: "/categories/trackpants.png",
  shorts: "/categories/shorts.png",
  skirts: "/categories/skirts.png",
  jackets: "/categories/jackets.png",
  blazers: "/categories/blazers.png",
  hoodies: "/categories/hoodies.png",
  sweatshirts: "/categories/sweatshirts.png",
  sweaters: "/categories/sweaters.png",
  accessories: "/categories/accessories.png",
};

export function categoryToSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function slugToCategory(slug: string): string {
  const s = slug.toLowerCase();
  if (s === "all") return "All";
  if (s === "curated-picks") return "Curated Picks";
  if (s === "zerise-products") return "Zérise Products";
  const found = CATEGORIES.find((c) => categoryToSlug(c) === s);
  return found ?? slug.replace(/-/g, " ");
}

export interface ColorVariant {
  name: string;
  hex: string;
  image_urls: string[];
  original_price?: number;
  discounted_price?: number;
}

export type LinkStatus = "healthy" | "check_needed" | "broken";

export interface Product {
  id: string;
  product_code: string; // e.g. 'ZR-001'
  product_type: ProductType;
  platform: AffiliatePlatform | null;
  title: string;
  caption: string | null;
  description: string | null;
  category: string;
  sub_category: string | null;
  gender: string | null;
  fit_type: string | null;
  fabric: string | null;
  color_tag: string | null;
  color_variants?: ColorVariant[];
  occasion: string | null;
  care_instructions: string | null;
  shipping_note: string | null;
  highlights: string[];
  original_price: number;
  discounted_price: number;
  image_urls: string[];
  sizes: string[];
  affiliate_url: string | null;
  tryon_enabled: boolean;
  is_featured: boolean;
  is_new_drop: boolean;
  buy_clicks: number;
  tryon_count: number;
  is_active: boolean;
  pair_with_codes?: string[];
  link_status?: LinkStatus;
  last_checked_at?: string | null;
  last_check_code?: number | null;
  created_at?: string;
}

export interface LiveSale {
  id: string;
  title: string;
  subtitle: string | null;
  platform: AffiliatePlatform;
  wishlink_url: string;
  badge_text: string;
  banner_image_url: string | null;
  click_count: number;
  link_status: LinkStatus;
  last_checked_at: string | null;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
}

export type HangingPreset =
  | "none"
  | "onam"
  | "vishu"
  | "christmas"
  | "new_year"
  | "diwali"
  | "sale_flash"
  | "custom";

export type CustomHangingStyle =
  | "bunting"
  | "lanterns"
  | "flowers"
  | "stars"
  | "tags"
  | "baubles";

export interface SiteSettings {
  id: number;
  whatsapp_number: string;
  global_daily_tryon_cap: number;
  global_tryons_today: number;
  is_tryon_enabled: boolean;
  hero_video_url?: string | null;
  active_hanging?: HangingPreset;
  custom_hanging_text?: string | null;
  custom_hanging_colors?: string[];
  custom_hanging_style?: CustomHangingStyle;
  show_santa_hat?: boolean;
  show_snowfall?: boolean;
  show_2027?: boolean;
}

export interface PromoBanner {
  id: string;
  title: string;
  image_url: string;
  cta_link: string;
  display_order: number;
  is_active: boolean;
  created_at?: string;
}

export const DEFAULT_PROMO_BANNERS: PromoBanner[] = [
  {
    id: "default-winter-27",
    title: "Winter 27 Edit",
    image_url: "/banners/winter-27-edit.png",
    cta_link: "/shop/all",
    display_order: 1,
    is_active: true,
  },
  {
    id: "default-wear-it-out",
    title: "Wear It Out",
    image_url: "/banners/wear-it-out.png",
    cta_link: "/wear-it-out",
    display_order: 2,
    is_active: true,
  },
  {
    id: "default-free-credits",
    title: "Get Free Try-On Credits",
    image_url: "/banners/free-credits.png",
    cta_link: "/referrals",
    display_order: 3,
    is_active: true,
  },
  {
    id: "default-under-999",
    title: "Under ₹999 Edit",
    image_url: "/banners/under-999.png",
    cta_link: "/under-999",
    display_order: 4,
    is_active: true,
  },
];
