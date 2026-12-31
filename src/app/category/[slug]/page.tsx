import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Product, slugToCategory } from "@/types/product";
import { CategoryView } from "@/components/CategoryView";
import { BrandLoader } from "@/components/Preloader";

async function CategoryLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug).toLowerCase();
  const title = slugToCategory(decodedSlug);

  let products: Product[] = [];

  try {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      const supabase = await createClient();
      let query = supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .or("link_status.is.null,link_status.neq.broken")
        .order("created_at", { ascending: false });

      if (decodedSlug === "curated-picks") {
        query = query.eq("product_type", "affiliate");
      } else if (decodedSlug === "zerise-products") {
        query = query.eq("product_type", "resell");
      } else if (
        decodedSlug === "men" ||
        decodedSlug === "women" ||
        decodedSlug === "kids"
      ) {
        query = query.ilike("gender", title);
      } else if (decodedSlug !== "all") {
        query = query.ilike("category", title);
      }

      const { data } = await query;
      if (data) products = data as Product[];
    }
  } catch {
    products = [];
  }

  return <CategoryView slug={decodedSlug} title={title} products={products} />;
}

export default function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<BrandLoader />}>
      <CategoryLoader params={params} />
    </Suspense>
  );
}
