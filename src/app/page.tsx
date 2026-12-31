import { Suspense } from "react";
import { Storefront } from "@/components/Storefront";
import { StyleIntro } from "@/components/StyleIntro";
import { createClient } from "@/lib/supabase/server";
import { LiveSale, Product } from "@/types/product";

async function StorefrontLoader() {
  let products: Product[] = [];
  let liveSales: LiveSale[] = [];
  let heroVideoUrl: string | null = null;

  try {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      const supabase = await createClient();
      const [{ data: dbProducts }, { data: dbSales }, { data: settings }] =
        await Promise.all([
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
            .select("hero_video_url")
            .eq("id", 1)
            .maybeSingle(),
        ]);

      if (dbProducts) {
        products = dbProducts as Product[];
      }
      if (dbSales) {
        liveSales = dbSales as LiveSale[];
      }
      if (settings?.hero_video_url) {
        heroVideoUrl = settings.hero_video_url;
      }
    }
  } catch {
    products = [];
    liveSales = [];
  }

  return (
    <>
      <StyleIntro heroVideoUrl={heroVideoUrl} />
      <Storefront products={products} liveSales={liveSales} />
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
