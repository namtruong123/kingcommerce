import type { Metadata, Viewport } from "next";
import { ClientErrorReporter } from "@/components/common/ClientErrorReporter";
import { Providers } from "@/providers";
import "@/app/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "Huy Phát Electronics",
    template: "%s | Huy Phát Electronics",
  },
  description: "Phụ kiện, cáp, hub, KVM và thiết bị kết nối chính hãng Huy Phát Electronics.",
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "Huy Phát Electronics",
    title: "Huy Phát Electronics",
    description: "Phụ kiện, cáp, hub, KVM và thiết bị kết nối chính hãng.",
    images: ["/images/hp-electronics-logo.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Huy Phat",
  },
};

export const viewport: Viewport = {
  themeColor: "#4169e1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "Huy Phát Electronics",
              url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
              logo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/images/hp-electronics-logo.png`,
              contactPoint: {
                "@type": "ContactPoint",
                telephone: "0866 616 878",
                contactType: "sales",
                areaServed: "VN",
              },
            }),
          }}
        />
        <Providers>
          <ClientErrorReporter />
          {children}
        </Providers>
      </body>
    </html>
  );
}
