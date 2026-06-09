"use client";

import { BrandCatalogLandingPage } from "@/app/landing-pages/shared/BrandCatalogLandingPage";

export default function MPardLandingPage() {
  return (
    <BrandCatalogLandingPage
      brandKey="m-pard"
      brandTerms={["M-PARD", "MPARD", "m pard"]}
      accentClass="from-violet-700 via-purple-700 to-indigo-600"
    />
  );
}
