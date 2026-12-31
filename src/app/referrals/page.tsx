import { Suspense } from "react";
import { ReferralsHub } from "@/components/ReferralsHub";
import { BrandLoader } from "@/components/Preloader";

export default function ReferralsPage() {
  return (
    <Suspense fallback={<BrandLoader />}>
      <ReferralsHub />
    </Suspense>
  );
}
