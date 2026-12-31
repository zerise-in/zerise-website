import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Product } from "@/types/product";
import { CategoryView } from "@/components/CategoryView";
import { BrandLoader } from "@/components/Preloader";

async function ShopAllLoader() {
  let products: Product[] = [];

  try {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      const supabase = await createClient();
      const { data } = await supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .or("link_status.is.null,link_status.neq.broken")
        .order("created_at", { ascending: false });

      if (data) products = data as Product[];
    }
  } catch {
    products = [];
  }

  return <CategoryView slug="all" title="All Outfits" products={products} />;
}

export default function ShopAllPage() {
  return (
    <Suspense fallback={<BrandLoader />}>
      <ShopAllLoader />
    </Suspense>
  );
}
