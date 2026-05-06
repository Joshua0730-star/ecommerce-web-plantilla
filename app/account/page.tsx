"use client"

import Link from "next/link"
import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { User, Heart, Settings, LogOut, Home } from "lucide-react"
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

export default function AccountPage() {
  const router = useRouter()
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    let mounted = true

    const loadData = async () => {
      const timestamp = new Date().toISOString()
      console.log(`[${timestamp}] [/account] Loading user data...`)
      
      try {
        console.log(`[${timestamp}] [/account] Fetching /api/auth/me with credentials: include`)
        const userRes = await fetch("/api/auth/me", { 
          cache: "no-store",
          credentials: "include",
        })

        console.log(`[${timestamp}] [/account] Response status: ${userRes.status}`)
        console.log(`[${timestamp}] [/account] Response ok: ${userRes.ok}`)
        
        const responseText = await userRes.text()
        console.log(`[${timestamp}] [/account] Response body: ${responseText.substring(0, 200)}`)
        
        let userData: any = {}
        try {
          userData = JSON.parse(responseText)
        } catch {
          console.error(`[${timestamp}] [/account] Failed to parse response as JSON`)
        }

        if (userRes.status === 401) {
          console.log(`[${timestamp}] [/account] Got 401 - redirecting to /login`)
          console.log(`[${timestamp}] [/account] Debug info from server:`, userData.debug)
          router.push("/login?next=/account")
          return
        }

        if (!userRes.ok || !userData?.user) {
          console.log(`[${timestamp}] [/account] Response not ok or no user`)
          throw new Error(userData?.error ?? "No se pudo cargar la sesión")
        }

        console.log(`[${timestamp}] [/account] User loaded successfully:`, userData.user.email)
        if (mounted) {
          setUser(userData.user)
          setError(null)
        }
      } catch (fetchError: any) {
        console.error(`[${timestamp}] [/account] Fetch error:`, fetchError.message)
        if (mounted) {
          setError(fetchError?.message ?? "No se pudo cargar la cuenta")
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
                {loading ? (
                  <p className="text-sm text-muted-foreground">Cargando tu sesión...</p>
                ) : error ? (
                  <p className="text-sm text-destructive">{error}</p>
                ) : (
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
                )}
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