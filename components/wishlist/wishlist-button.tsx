"use client"

import { useState } from "react"
import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface WishlistButtonProps {
  productId: string
  className?: string
  size?: "sm" | "md" | "lg"
}

export function WishlistButton({ productId, className, size = "md" }: WishlistButtonProps) {
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleToggleWishlist = async () => {
    setIsLoading(true)
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 300))
    setIsWishlisted(!isWishlisted)
    setIsLoading(false)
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
      <Heart size={iconSizes[size]} className={cn("transition-all duration-200", isWishlisted ? "fill-current" : "")} />
    </Button>
  )
}
