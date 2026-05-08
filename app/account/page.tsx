"use client"

import Link from "next/link"
import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { User, Heart, Settings, LogOut, Home, Package, Shield, Bell, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type CurrentUser = {
  email: string
  name: string
  lastLoginAt?: string | null
}

function formatDate(value?: string | null) {
  if (!value) return "No disponible"
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeStyle: "short" }).format(new Date(value))
}

function GuestView() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="max-w-2xl mx-auto text-center space-y-10">
        <div className="relative">
          <div className="w-28 h-28 mx-auto rounded-full bg-gradient-to-br from-accent/20 to-accent/5 flex items-center justify-center border-2 border-accent/20 shadow-lg shadow-accent/10">
            <User className="h-12 w-12 text-accent" />
          </div>
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-accent animate-pulse" />
        </div>

        <div className="space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Tu estilo, tu
            <span className="block font-serif italic text-accent">espacio personal</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-md mx-auto leading-relaxed">
            Accede a tus pedidos, guarda tus gorras favoritas y disfruta de una experiencia de compra sin fricción.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" className="text-base px-8 group">
            <Link href="/login?next=/account">
              Iniciar sesión
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="text-base px-8">
            <Link href="/login?next=/account">
              Crear cuenta
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-border/50">
          <div className="group space-y-3 p-4 rounded-xl transition-colors hover:bg-muted/50">
            <div className="w-12 h-12 mx-auto rounded-lg bg-accent/10 flex items-center justify-center transition-colors group-hover:bg-accent/20">
              <Package className="h-6 w-6 text-accent" />
            </div>
            <h3 className="font-semibold text-sm">Seguimiento de pedidos</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Consulta el estado de tus compras en tiempo real
            </p>
          </div>

          <div className="group space-y-3 p-4 rounded-xl transition-colors hover:bg-muted/50">
            <div className="w-12 h-12 mx-auto rounded-lg bg-accent/10 flex items-center justify-center transition-colors group-hover:bg-accent/20">
              <Heart className="h-6 w-6 text-accent" />
            </div>
            <h3 className="font-semibold text-sm">Lista de deseos</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Guarda tus gorras favoritas para después
            </p>
          </div>

          <div className="group space-y-3 p-4 rounded-xl transition-colors hover:bg-muted/50">
            <div className="w-12 h-12 mx-auto rounded-lg bg-accent/10 flex items-center justify-center transition-colors group-hover:bg-accent/20">
              <Shield className="h-6 w-6 text-accent" />
            </div>
            <h3 className="font-semibold text-sm">Compras seguras</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Checkout rápido con tus datos guardados
            </p>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          ¿Primera vez aquí?{" "}
          <Link href="/login?next=/account" className="text-accent hover:underline font-medium">
            Crea tu cuenta gratis
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function AccountPage() {
  const router = useRouter()
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [isGuest, setIsGuest] = useState(false)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    let mounted = true

    const loadData = async () => {
      try {
        let userRes = await fetch("/api/auth/me", {
          cache: "no-store",
          credentials: "include",
        })

        let userData = await userRes.json().catch(() => ({}))

        if (!userRes.ok || !userData?.user) {
          const refreshRes = await fetch("/api/auth/refresh", { method: "POST" })
          if (refreshRes.ok) {
            userRes = await fetch("/api/auth/me", { cache: "no-store", credentials: "include" })
            userData = await userRes.json().catch(() => ({}))
          }
        }

        if (!userRes.ok || !userData?.user) {
          if (mounted) {
            setIsGuest(true)
            setLoading(false)
          }
          return
        }

        if (mounted) {
          setUser(userData.user)
          setIsGuest(false)
        }
      } catch {
        if (mounted) {
          setIsGuest(true)
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadData()

    return () => {
      mounted = false
    }
  }, [])

  const handleLogout = () => {
    startTransition(async () => {
      await fetch("/api/auth/logout", { method: "POST" })
      router.push("/login")
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-16">
          <div className="flex gap-2 mb-6">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">
                <Home className="h-4 w-4" />
              </Link>
            </Button>
            <span className="text-muted-foreground">/</span>
            <span className="text-foreground font-medium">Mi cuenta</span>
          </div>
          <div className="flex items-center justify-center min-h-[50vh]">
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 mx-auto border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
              <p className="text-sm text-muted-foreground">Cargando tu sesión...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isGuest) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-16">
          <div className="flex gap-2 mb-6">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">
                <Home className="h-4 w-4" />
              </Link>
            </Button>
            <span className="text-muted-foreground">/</span>
            <span className="text-foreground font-medium">Mi cuenta</span>
          </div>
          <GuestView />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="flex gap-2 mb-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">
              <Home className="h-4 w-4" />
            </Link>
          </Button>
          <span className="text-muted-foreground">/</span>
          <span className="text-foreground font-medium">Mi cuenta</span>
        </div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Mi <span className="font-serif italic text-accent">cuenta</span>
          </h1>
          <p className="text-muted-foreground">Gestiona tu información personal</p>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/10">
                    <User className="h-5 w-5 text-accent" />
                    <span className="font-medium">Perfil</span>
                  </div>
                  
                  <Link href="/wishlist" className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors">
                    <Heart className="h-5 w-5" />
                    <span>Lista de deseos</span>
                  </Link>
                  <Link
                    href="/account/settings"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors"
                  >
                    <Settings className="h-5 w-5" />
                    <span>Configuración</span>
                  </Link>
                  <button
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors w-full text-left disabled:opacity-60"
                    onClick={handleLogout}
                    disabled={isPending}
                  >
                    <LogOut className="h-5 w-5" />
                    <span>{isPending ? "Cerrando sesión..." : "Cerrar sesión"}</span>
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-3 space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Información personal</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Nombre</label>
                    <p className="font-medium">{user?.name ?? "No disponible"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Email</label>
                    <p className="font-medium">{user?.email ?? "No disponible"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Último acceso</label>
                    <p className="font-medium">{formatDate(user?.lastLoginAt)}</p>
                  </div>
                </div>
                <Button variant="outline">Editar información</Button>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardContent className="pt-6 text-center space-y-3">
                  <Heart className="h-8 w-8 text-accent mx-auto" />
                  <h3 className="font-medium">Lista de deseos</h3>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/wishlist">Ver lista</Link>
                  </Button>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6 text-center space-y-3">
                  <User className="h-8 w-8 text-accent mx-auto" />
                  <h3 className="font-medium">Soporte</h3>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/contact">Contactar</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
