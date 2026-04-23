"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { Loader2, CheckCircle } from "lucide-react"

export default function TransitionPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get("redirect") || "/"
  const message = searchParams.get("message") || "Redirigiendo..."
  const success = searchParams.get("success") === "true"
  const [countdown, setCountdown] = useState(2)

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          router.replace(redirectTo)
          return 0
        }
        return prev - 1
      })
    }, 800)

    return () => clearInterval(interval)
  }, [router, redirectTo])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-6 max-w-md px-4">
        {success ? (
          <CheckCircle className="h-16 w-16 mx-auto text-green-500 animate-bounce" />
        ) : (
          <Loader2 className="h-16 w-16 mx-auto text-accent animate-spin" />
        )}
        
        <h2 className="text-2xl font-bold">
          {success ? "¡Éxito!" : message}
        </h2>
        
        <p className="text-muted-foreground">
          {success 
            ? "Serás redirigido automáticamente en un momento..."
            : "Por favor espera mientras procesamos tu solicitud"
          }
        </p>

        <div className="flex justify-center">
          <span className="text-sm text-muted-foreground animate-pulse">
            •••
          </span>
        </div>
      </div>
    </div>
  )
}