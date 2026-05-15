"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Home, User, ShoppingBag, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AccountOverview } from "./account-overview"

function GuestView() {
  return (
    <div className="container mx-auto px-4 py-16">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 mb-8 text-sm">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <Home className="h-4 w-4" />
          </Link>
        </Button>
        <span className="text-muted-foreground">/</span>
        <span className="text-foreground font-medium">Mi cuenta</span>
      </nav>

      <div className="max-w-md mx-auto text-center space-y-6 py-12">
        <div className="w-20 h-20 mx-auto rounded-full bg-accent/10 flex items-center justify-center">
          <User className="h-10 w-10 text-accent" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Tu <span className="font-serif italic text-accent">cuenta</span>
          </h1>
          <p className="text-muted-foreground">
            Inicia sesión para ver tus pedidos, gestionar direcciones y recibir
            actualizaciones en tiempo real.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild size="lg">
            <Link href="/login?next=/account">
              Iniciar sesión
              <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/register?next=/account">Crear cuenta</Link>
          </Button>
        </div>

        <div className="pt-6 border-t border-border">
          <Button asChild variant="ghost" size="sm">
            <Link href="/collections">
              <ShoppingBag className="h-4 w-4 mr-2" />
              Seguir explorando
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}

function AccountSkeleton() {
  return (
    <div className="container mx-auto px-4 py-16">
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 mx-auto border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Cargando tu sesión...</p>
        </div>
      </div>
    </div>
  )
}

export default function AccountPage() {
  const [status, setStatus] = useState<"loading" | "authed" | "guest">("loading")

  useEffect(() => {
    let mounted = true

    const check = async () => {
      try {
        let res = await fetch("/api/auth/me", { cache: "no-store", credentials: "include" })
        let data = await res.json().catch(() => ({}))

        if (!res.ok || !data?.user) {
          // Intentar refrescar la sesión antes de declarar guest
          const refresh = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
          if (refresh.ok) {
            res = await fetch("/api/auth/me", { cache: "no-store", credentials: "include" })
            data = await res.json().catch(() => ({}))
          }
        }

        if (!mounted) return
        setStatus(res.ok && data?.user ? "authed" : "guest")
      } catch {
        if (mounted) setStatus("guest")
      }
    }

    check()
    return () => {
      mounted = false
    }
  }, [])

  if (status === "loading") return <AccountSkeleton />
  if (status === "guest") return <GuestView />
  return <AccountOverview />
}
