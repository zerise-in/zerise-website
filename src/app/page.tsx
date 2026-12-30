import { Suspense } from "react";
import { Storefront } from "@/components/Storefront";
import { StyleIntro } from "@/components/StyleIntro";
import { createClient } from "@/lib/supabase/server";
import { Product } from "@/types/product";

async function StorefrontLoader() {
  let products: Product[] = [];
  let heroVideoUrl: string | null = null;

  try {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      const supabase = await createClient();
      const [{ data: dbProducts }, { data: settings }] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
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
      if (settings?.hero_video_url) {
        heroVideoUrl = settings.hero_video_url;
      }
    }
  } catch {
    products = [];
  }

  return (
    <>
      <StyleIntro heroVideoUrl={heroVideoUrl} />
      <Storefront products={products} />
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
