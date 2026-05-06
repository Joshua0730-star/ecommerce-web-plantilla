import type React from "react"
import type { Metadata } from "next"
import { Inter, Playfair_Display } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import "./globals.css"
import { AppProvider } from "@/contexts/app-context"
import { CartSync } from "@/components/cart/cart-sync"
import { Header } from "@/components/header/header"
import { Footer } from "@/components/footer/footer"
import { ToastNotifications } from "@/components/notifications/toast-notifications"
import { ToastContainer } from "@/components/notifications/toast"
import { ProductComparison } from "@/components/product/product-comparison"
import { PageTransition } from "@/components/ui/page-transition"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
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
    generator: 'v0.app'
}

function GlobalComponents() {
  return (
    <>
      <ToastNotifications />
      <ToastContainer />
      <ProductComparison />
    </>
  )
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className={`${inter.variable} ${playfair.variable}`}>
      <head>
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes pageFadeIn {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .page-content {
            animation: pageFadeIn 0.25s ease-out forwards;
          }
        `}} />
      </head>
      <body className="font-sans antialiased">
        <AppProvider>
          <CartSync />
          <Header />
          <div className="min-h-screen flex flex-col">
            <main className="flex-1 page-content">
              <Suspense fallback={null}>{children}</Suspense>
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
