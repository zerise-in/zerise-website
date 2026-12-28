import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DEMO_PRODUCTS } from "@/data/demoProducts";
import { createClient } from "@/lib/supabase/server";
import { Product } from "@/types/product";
import { TryOnStudio } from "@/components/TryOnStudio";

async function TryOnLoader({
  params,
}: {
  params: Promise<{ productCode: string }>;
}) {
  const { productCode } = await params;
  const code = decodeURIComponent(productCode).toUpperCase();

  let product: Product | undefined = DEMO_PRODUCTS.find(
    (p) => p.product_code.toUpperCase() === code
  );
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
          .eq("product_code", code)
          .maybeSingle(),
        supabase
          .from("site_settings")
          .select("whatsapp_number")
          .eq("id", 1)
          .maybeSingle(),
      ]);

      if (dbProd) product = dbProd as Product;
      if (settings?.whatsapp_number) whatsappNumber = settings.whatsapp_number;
    }
  } catch {
    // Fallback to DEMO_PRODUCTS
  }

  if (!product) {
    notFound();
  }

  return <TryOnStudio product={product} whatsappNumber={whatsappNumber} />;
}

export default function TryOnPage({
  params,
}: {
  params: Promise<{ productCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center py-20 text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
          Loading Studio Fitting Room...
        </div>
      }
    >
      <TryOnLoader params={params} />
    </Suspense>
  );
}
