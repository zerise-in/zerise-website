import { Suspense } from "react";
import { Storefront } from "@/components/Storefront";
import { StyleIntro } from "@/components/StyleIntro";
import { createClient } from "@/lib/supabase/server";
import { Product } from "@/types/product";

async function StorefrontLoader() {
  let products: Product[] = [];

  try {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      const supabase = await createClient();
      const { data: dbProducts } = await supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (dbProducts) {
        products = dbProducts as Product[];
      }
    }
  } catch {
    products = [];
  }

  return (
    <>
      <StyleIntro />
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
