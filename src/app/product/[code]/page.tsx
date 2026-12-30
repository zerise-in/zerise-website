import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Product } from "@/types/product";
import { ProductDetailView } from "@/components/ProductDetailView";
import { BrandLoader } from "@/components/Preloader";

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decodedCode = decodeURIComponent(code).toUpperCase();

  let product: Product | null = null;
  let relatedProducts: Product[] = [];
  let whatsappNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919188631390";

  try {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      const supabase = await createClient();
      const [{ data: dbProd }, { data: settings }] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .eq("product_code", decodedCode)
          .eq("is_active", true)
          .maybeSingle(),
        supabase
          .from("site_settings")
          .select("whatsapp_number")
          .eq("id", 1)
          .maybeSingle(),
      ]);

      if (dbProd) {
        product = dbProd as Product;
        const { data: related } = await supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .eq("category", product.category)
          .neq("id", product.id)
          .limit(6);
        if (related) relatedProducts = related as Product[];
      }
      if (settings?.whatsapp_number) {
        whatsappNumber = settings.whatsapp_number;
      }
    }
  } catch {
    product = null;
  }

  if (!product) {
    notFound();
  }

  return (
    <ProductDetailView
      product={product}
      relatedProducts={relatedProducts}
      whatsappNumber={whatsappNumber}
    />
  );
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense fallback={<BrandLoader />}>
      <ProductDetailLoader params={params} />
    </Suspense>
  );
}
