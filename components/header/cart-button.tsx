"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function CartButton() {
  const [count, setCount] = useState(0)

  const fetchCount = async () => {
    try {
      const res = await fetch("/api/cart/count", { 
        cache: "no-store",
        next: { revalidate: 0 }
      })
      const data = await res.json()
      setCount(data.count || 0)
    } catch (error) {
      console.error("Error fetching cart count:", error)
    }
  }

  useEffect(() => {
    fetchCount()

    const handleCartUpdate = () => {
      fetchCount()
    }

    window.addEventListener("cart-updated", handleCartUpdate)

    const interval = setInterval(fetchCount, 30000)

    return () => {
      window.removeEventListener("cart-updated", handleCartUpdate)
      clearInterval(interval)
    }
  }, [])

  return (
    <Button asChild variant="ghost" size="sm" className="relative">
      <Link href="/cart">
        <ShoppingBag className="h-5 w-5" />
        {count > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
          >
            {count > 99 ? "99+" : count}
          </Badge>
        )}
        <span className="sr-only">Carrito de compras ({count} productos)</span>
      </Link>
    </Button>
  )
}