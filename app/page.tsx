import { Header } from "@/components/header/header"
import { HeroSection } from "@/components/home/hero-section"
import { FeaturedProducts } from "@/components/home/featured-products"
import { TrendingProducts } from "@/components/home/trending-products"
import { CategoriesSection } from "@/components/home/categories-section"
import { TestimonialsSection } from "@/components/home/testimonials-section"

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <HeroSection />
        <FeaturedProducts />
        <TrendingProducts />
        <CategoriesSection />
        <TestimonialsSection />
      </main>
    </div>
  )
}
