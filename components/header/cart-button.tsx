"use client"

import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useCart } from "@/contexts/app-context"

export function CartButton() {
  const { cartItemsCount, toggleCart } = useCart()

  return (
    <Button asChild variant="ghost" size="sm" className="relative">
      <Link href="/cart">
        <ShoppingBag className="h-5 w-5" />
        {cartItemsCount > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
          >
            {cartItemsCount > 99 ? "99+" : cartItemsCount}
          </Badge>
        )}
        <span className="sr-only">Carrito de compras ({cartItemsCount} productos)</span>
      </Link>
    </Button>
  )
}
