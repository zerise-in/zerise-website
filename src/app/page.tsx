import { Suspense } from "react";
import { Storefront } from "@/components/Storefront";
import { DEMO_PRODUCTS } from "@/data/demoProducts";
import { createClient } from "@/lib/supabase/server";
import { Product } from "@/types/product";

async function StorefrontLoader() {
  let products: Product[] = DEMO_PRODUCTS;
  let whatsappNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919188631390";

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
          .select("whatsapp_number")
          .eq("id", 1)
          .maybeSingle(),
      ]);

      if (dbProducts && dbProducts.length > 0) {
        products = dbProducts as Product[];
      }
      if (settings?.whatsapp_number) {
        whatsappNumber = settings.whatsapp_number;
      }
    }
  } catch {
    // Fallback cleanly to DEMO_PRODUCTS if Supabase tables aren't created yet
  }

  return <Storefront products={products} whatsappNumber={whatsappNumber} />;
}

export default function HomePage() {
  const defaultWhatsapp =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919188631390";

  return (
    <Suspense
      fallback={
        <Storefront products={DEMO_PRODUCTS} whatsappNumber={defaultWhatsapp} />
      }
    >
      <StorefrontLoader />
    </Suspense>
  );
}
