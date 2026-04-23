"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toastWarning } from "@/components/notifications/toast"

interface CheckoutButtonProps {
  disabled?: boolean
  cartItemsCount?: number
}

export function CheckoutButton({ disabled, cartItemsCount = 0 }: CheckoutButtonProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const handleCheckout = async () => {
    if (cartItemsCount === 0) {
      toastWarning("Carrito vacío", "Agrega productos antes de proceder al pago")
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/check-auth")

      if (!response.ok) {
        router.push("/login?redirect=/checkout")
        return
      }

      const data = await response.json()

      if (!data.authenticated) {
        router.push("/login?redirect=/checkout")
        return
      }

      router.push("/checkout")
    } catch (error) {
      console.error("Auth check error:", error)
      router.push("/login?redirect=/checkout")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button
      size="lg"
      className="w-full"
      onClick={handleCheckout}
      disabled={disabled || isLoading}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Verificando...
        </>
      ) : (
        <>
          Proceder al pago
          <ArrowRight className="ml-2 h-4 w-4" />
        </>
      )}
    </Button>
  )
}