"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { Loader2, CheckCircle } from "lucide-react"

export default function TransitionPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawRedirect = searchParams.get("redirect") || "/"
  const redirectTo = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/"
  const message = searchParams.get("message") || "Redirigiendo..."
  const success = searchParams.get("success") === "true"
  const [countdown, setCountdown] = useState(2)

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 800)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (countdown === 0) {
      router.replace(redirectTo)
    }
  }, [countdown, router, redirectTo])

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