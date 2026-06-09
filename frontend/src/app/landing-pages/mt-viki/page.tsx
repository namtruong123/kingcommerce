"use client";

import { BrandCatalogLandingPage } from "@/app/landing-pages/shared/BrandCatalogLandingPage";

export default function MTVikiLandingPage() {
  return (
    <BrandCatalogLandingPage
      brandKey="mt-viki"
      brandTerms={["MT-VIKI", "MT VIKI", "MTVIKI"]}
      accentClass="from-red-700 via-rose-700 to-slate-900"
    />
  );
}
