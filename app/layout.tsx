import type React from "react";
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Suspense } from "react";
import "./globals.css";
import { AppProvider } from "@/contexts/app-context";
import { NextAuthProvider } from "@/components/providers/session-provider";
import { Header } from "@/components/header/header";
import { Footer } from "@/components/footer/footer";
import { CartSync } from "@/components/cart/cart-sync";
import { GlobalComponents } from "@/components/global-components";
import { BottomNav } from "@/components/global/bottom-nav";

export const metadata: Metadata = {
  title: "ShopyJay - Tienda Online Premium",
  description:
    "Descubre productos exclusivos en ShopyJay. Diseños únicos, calidad superior y estilo que define tu personalidad.",
  keywords: [
    "shopyjay",
    "tienda online",
    "productos premium",
    "streetwear",
    "moda",
  ],
  authors: [{ name: "ShopyJay" }],
  creator: "ShopyJay",
  publisher: "ShopyJay",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://shopyjay.com"),
  openGraph: {
    title: "ShopyJay - Tienda Online Premium",
    description: "Descubre productos exclusivos en ShopyJay.",
    url: "https://shopyjay.com",
    siteName: "ShopyJay",
    locale: "es_ES",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ShopyJay - Tienda Online Premium",
    description: "Descubre productos exclusivos en ShopyJay.",
    creator: "@shopyjay",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "google-site-verification-code",
  },
  generator: "v0.app",
};

function PageSkeleton() {
  return (
    <div className="min-h-screen animate-pulse">
      <div className="h-16 bg-muted/50" />
      <div className="container mx-auto px-4 py-16 space-y-8">
        <div className="h-8 bg-muted/50 rounded w-1/3" />
        <div className="h-4 bg-muted/50 rounded w-2/3" />
        <div className="grid grid-cols-3 gap-6 mt-12">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-[4/5] bg-muted/50 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="scroll-smooth">
      <head>
        <link
          rel="preconnect"
          href="https://rnoytfvlqswuzmgnsads.supabase.co"
        />
      </head>
      <body className="font-sans antialiased">
        <NextAuthProvider>
          <AppProvider>
            <CartSync />
            <Header />
            <div className="min-h-screen flex flex-col pb-16 md:pb-0">
              <main className="flex-1 page-content">
                <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
              </main>
              <Footer />
            </div>
            <BottomNav />
            <GlobalComponents />
          </AppProvider>
        </NextAuthProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
