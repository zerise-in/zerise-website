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
  let pairedProducts: Product[] = [];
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
        const pairCodes = Array.isArray(product.pair_with_codes)
          ? product.pair_with_codes.filter(Boolean)
          : [];

        const [{ data: related }, { data: paired }] = await Promise.all([
          supabase
            .from("products")
            .select("*")
            .eq("is_active", true)
            .or("link_status.is.null,link_status.neq.broken")
            .eq("category", product.category)
            .neq("id", product.id)
            .limit(6),
          pairCodes.length > 0
            ? supabase
                .from("products")
                .select("*")
                .in("product_code", pairCodes)
                .eq("is_active", true)
                .or("link_status.is.null,link_status.neq.broken")
            : Promise.resolve({ data: null }),
        ]);

        if (related) relatedProducts = related as Product[];
        if (paired) pairedProducts = paired as Product[];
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
      pairedProducts={pairedProducts}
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
