import type React from "react"
import type { Metadata } from "next"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import dynamic from "next/dynamic"
import "./globals.css"
import { AppProvider } from "@/contexts/app-context"
import { Header } from "@/components/header/header"
import { Footer } from "@/components/footer/footer"

const CartSync = dynamic(() => import("@/components/cart/cart-sync").then(mod => ({ default: mod.CartSync })), {
  ssr: false,
})

const GlobalComponents = dynamic(() => import("@/components/global-components").then(mod => ({ default: mod.GlobalComponents })), {
  ssr: false,
})

export const metadata: Metadata = {
  title: "Cap's Bro - Gorras Exclusivas Premium",
  description:
    "Descubre la colección más exclusiva de gorras premium. Diseños únicos, calidad superior y estilo urbano que define tu personalidad.",
  keywords: "gorras premium, caps exclusivas, streetwear, moda urbana, accesorios premium",
  authors: [{ name: "Cap's Bro" }],
  creator: "Cap's Bro",
  publisher: "Cap's Bro",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://capsbro.com"),
  openGraph: {
    title: "Cap's Bro - Gorras Exclusivas Premium",
    description: "Descubre la colección más exclusiva de gorras premium.",
    url: "https://capsbro.com",
    siteName: "Cap's Bro",
    locale: "es_ES",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cap's Bro - Gorras Exclusivas Premium",
    description: "Descubre la colección más exclusiva de gorras premium.",
    creator: "@capsbro",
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
}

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
  )
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://rnoytfvlqswuzmgnsads.supabase.co" />
      </head>
      <body className="font-sans antialiased">
        <AppProvider>
          <CartSync />
          <Header />
          <div className="min-h-screen flex flex-col">
            <main className="flex-1 page-content">
              <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
            </main>
            <Footer />
          </div>
          <GlobalComponents />
        </AppProvider>
        <Analytics />
      </body>
    </html>
  )
}
