import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Product } from "@/types/product";
import { WearItOutHub } from "@/components/WearItOutHub";
import { BrandLoader } from "@/components/Preloader";

async function WearItOutLoader() {
  let products: Product[] = [];
  let whatsappNumber = "919999999999";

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
          .eq("tryon_enabled", true)
          .or("link_status.is.null,link_status.neq.broken")
          .order("created_at", { ascending: false }),
        supabase
          .from("site_settings")
          .select("whatsapp_number")
          .eq("id", 1)
          .maybeSingle(),
      ]);

      if (dbProducts) products = dbProducts as Product[];
      if (settings?.whatsapp_number) whatsappNumber = settings.whatsapp_number;
    }
  } catch {
    products = [];
  }

  return <WearItOutHub products={products} whatsappNumber={whatsappNumber} />;
}

export default function WearItOutPage() {
  return (
    <Suspense fallback={<BrandLoader />}>
      <WearItOutLoader />
    </Suspense>
  );
}
