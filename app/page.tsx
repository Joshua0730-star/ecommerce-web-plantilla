import { Header } from "@/components/header/header"
import { HeroSection } from "@/components/home/hero-section"
import { FeaturedProductsSection } from "@/components/home/featured-products"
import { TrendingProductsSection } from "@/components/home/trending-products"
import { CategoriesSection } from "@/components/home/categories-section"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { getHomePageData } from "@/lib/data/home"

export const revalidate = 300

export default async function HomePage() {
  const { featured, trending, categories } = await getHomePageData()

  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <HeroSection />
        <FeaturedProductsSection products={featured} />
        <TrendingProductsSection products={trending} />
        <CategoriesSection categories={categories} />
        <TestimonialsSection />
      </main>
    </div>
  )
}