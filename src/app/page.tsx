import { Suspense } from "react";
import { Storefront } from "@/components/Storefront";
import { StyleIntro } from "@/components/StyleIntro";
import { EventHangings } from "@/components/EventHangings";
import { createClient } from "@/lib/supabase/server";
import {
  CustomHangingStyle,
  DEFAULT_PROMO_BANNERS,
  HangingPreset,
  LiveSale,
  Product,
  PromoBanner,
} from "@/types/product";

async function StorefrontLoader() {
  let products: Product[] = [];
  let liveSales: LiveSale[] = [];
  let promoBanners: PromoBanner[] = DEFAULT_PROMO_BANNERS;
  let heroVideoUrl: string | null = null;
  let activeHanging: HangingPreset = "none";
  let customHangingText: string | null = null;
  let customHangingColors: string[] | null = null;
  let customHangingStyle: CustomHangingStyle = "bunting";
  let showSnowfall = false;
  let show2027 = false;

  try {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      const supabase = await createClient();
      const [
        { data: dbProducts },
        { data: dbSales },
        { data: settings },
        { data: dbBanners },
      ] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .or("link_status.is.null,link_status.neq.broken")
          .order("created_at", { ascending: false }),
        supabase
          .from("live_sales")
          .select("*")
          .eq("is_active", true)
          .or("link_status.is.null,link_status.neq.broken")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false }),
        supabase
          .from("site_settings")
          .select(
            "hero_video_url, active_hanging, custom_hanging_text, custom_hanging_colors, custom_hanging_style, show_snowfall, show_2027"
          )
          .eq("id", 1)
          .maybeSingle(),
        supabase
          .from("promo_banners")
          .select("*")
          .eq("is_active", true)
          .order("display_order", { ascending: true })
          .order("created_at", { ascending: true }),
      ]);

      if (dbProducts) {
        products = dbProducts as Product[];
      }
      if (dbSales) {
        liveSales = dbSales as LiveSale[];
      }
      if (dbBanners && dbBanners.length > 0) {
        promoBanners = dbBanners as PromoBanner[];
      }
      if (settings?.hero_video_url) {
        heroVideoUrl = settings.hero_video_url;
      }
      if (settings?.active_hanging) {
        activeHanging = settings.active_hanging as HangingPreset;
      }
      if (settings?.custom_hanging_text) {
        customHangingText = settings.custom_hanging_text;
      }
      if (Array.isArray(settings?.custom_hanging_colors)) {
        customHangingColors = settings.custom_hanging_colors;
      }
      if (settings?.custom_hanging_style) {
        customHangingStyle = settings.custom_hanging_style as CustomHangingStyle;
      }
      if (typeof settings?.show_snowfall === "boolean") {
        showSnowfall = settings.show_snowfall;
      }
      if (typeof settings?.show_2027 === "boolean") {
        show2027 = settings.show_2027;
      }
    }
  } catch {
    products = [];
    liveSales = [];
    promoBanners = DEFAULT_PROMO_BANNERS;
  }

  return (
    <>
      <EventHangings
        preset={activeHanging}
        customText={customHangingText}
        customColors={customHangingColors}
        customStyle={customHangingStyle}
        showSnowfall={showSnowfall}
        show2027={show2027}
      />
      <StyleIntro heroVideoUrl={heroVideoUrl} />
      <Storefront
        products={products}
        liveSales={liveSales}
        promoBanners={promoBanners}
      />
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <>
          <StyleIntro />
          <Storefront products={[]} />
        </>
      }
    >
      <StorefrontLoader />
    </Suspense>
  );
}
