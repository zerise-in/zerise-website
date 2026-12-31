import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Product } from "@/types/product";
import { CategoryView } from "@/components/CategoryView";
import { BrandLoader } from "@/components/Preloader";

async function Under999Loader() {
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
        .lte("discounted_price", 999)
        .or("link_status.is.null,link_status.neq.broken")
        .order("discounted_price", { ascending: true })
        .order("created_at", { ascending: false });

      if (data) products = data as Product[];
    }
  } catch {
    products = [];
  }

  return (
    <CategoryView
      slug="under-999"
      title="Under ₹999 Edit"
      products={products}
    />
  );
}

export default function Under999Page() {
  return (
    <Suspense fallback={<BrandLoader />}>
      <Under999Loader />
    </Suspense>
  );
}
