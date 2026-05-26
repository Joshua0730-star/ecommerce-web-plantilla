import { cookies } from "next/headers"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CartList } from "@/components/cart/cart-list"
import { CheckoutButton } from "@/components/cart/checkout-button"
import { OrderSummary } from "@/components/cart/order-summary"
import { getCart } from "@/lib/cart/service"
import { CART_COOKIE_NAME } from "@/lib/cart/redis"

export const dynamic = "force-dynamic"

export default async function CartPage() {
  const cookieStore = await cookies()
  const sessionId = cookieStore.get(CART_COOKIE_NAME)?.value
  
  const { items } = await getCart()

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-accent">
            Inicio
          </Link>
          <span>/</span>
          <span className="text-foreground">Carrito de compras</span>
        </nav>

        <Button variant="ghost" asChild className="mb-6">
          <Link href="/collections">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Continuar comprando
          </Link>
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            Carrito de <span className="font-serif italic text-accent">compras</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            Los productos agregados aparecen aqui
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <CartList initialItems={items} sessionId={sessionId || ""} />
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <OrderSummary items={items} />
              <div className="mt-4">
                <CheckoutButton itemsCount={items.length} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}