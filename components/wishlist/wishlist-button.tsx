"use client"

import { useState, useEffect } from "react"
import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWishlist } from "@/contexts/app-context"
import { toastSuccess, toastError, toastWithAction } from "@/components/notifications/toast"

interface WishlistButtonProps {
  productId: string
  productSlug?: string
  productName?: string
  productPrice?: number
  productImage?: string
  className?: string
  size?: "sm" | "md" | "lg"
}

const WISHLIST_STORAGE_KEY = "capsbro_wishlist"

export function WishlistButton({
  productId,
  productSlug,
  productName,
  productPrice,
  productImage,
  className,
  size = "md",
}: WishlistButtonProps) {
  const { wishlist, toggleWishlist } = useWishlist()
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    const inWishlist = wishlist.some((item) => item.id === productId)
    setIsWishlisted(inWishlist)
  }, [productId, wishlist])

  useEffect(() => {
    let cancelled = false
    const checkAuth = async () => {
      try {
        let res = await fetch("/api/auth/me", { credentials: "include" })
        if (!res.ok) {
          await fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
          res = await fetch("/api/auth/me", { credentials: "include" })
        }
        if (!cancelled) setIsAuthenticated(res.ok)
      } catch {
        if (!cancelled) setIsAuthenticated(false)
      }
    }
    checkAuth()
    return () => { cancelled = true }
  }, [])

  const handleToggleWishlist = async () => {
    setIsLoading(true)

    try {
      if (isAuthenticated) {
        const method = isWishlisted ? "DELETE" : "POST"
        const res = await fetch("/api/wishlist", {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        })

        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error)
        }
      }

      const product = {
        id: productId,
        slug: productSlug || productId,
        name: productName || "",
        price: productPrice || 0,
        image: productImage || "",
        rating: 0,
        reviews: 0,
        description: "",
        category: "",
        features: [],
        images: [],
        colors: [],
        sizes: [],
      }
      toggleWishlist(product)

      if (!isWishlisted) {
        toastWithAction(
          "success",
          "Agregado a favoritos",
          "/wishlist",
          "Ver favoritos",
          productName ? `${productName} se agregó a tus favoritos` : "El producto se agregó a tus favoritos"
        )
      } else {
        toastSuccess(
          isWishlisted ? "Eliminado de favoritos" : "Agregado a favoritos",
          isWishlisted
            ? "El producto ha sido eliminado de tu lista de deseos"
            : "El producto ha sido agregado a tu lista de deseos"
        )
      }
    } catch (error) {
      console.error("Wishlist error:", error)
      toastError(
        "Error",
        error instanceof Error ? error.message : "No se pudo actualizar la lista de deseos"
      )
    } finally {
      setIsLoading(false)
    }
  }

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  }

  const iconSizes = {
    sm: 16,
    md: 20,
    lg: 24,
  }

  return (
    <Button
      variant="outline"
      size="icon"
      className={cn(
        sizeClasses[size],
        "rounded-full border-2 transition-all duration-200 hover:scale-105",
        isWishlisted
          ? "border-red-500 bg-red-50 text-red-500 hover:bg-red-100"
          : "border-neutral-300 bg-white text-neutral-600 hover:border-neutral-400",
        className,
      )}
      onClick={handleToggleWishlist}
      disabled={isLoading}
    >
      <Heart
        size={iconSizes[size]}
        className={cn("transition-all duration-200", isWishlisted ? "fill-current" : "")}
      />
    </Button>
  )
}