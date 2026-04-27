"use client"

import Link from "next/link"
import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { User, Package, Heart, Settings, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type CurrentUser = {
  email: string
  name: string
  lastLoginAt?: string | null
}

type Order = {
  id: string
  status: string
  total: number
  currency: string
  placedAt: string
  items: { id: string; productId: string; productName: string; productImage: string | null; quantity: number; unitPrice: number; subtotal: number }[]
}

function formatDate(value?: string | null) {
  if (!value) return "No disponible"
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeStyle: "short" }).format(new Date(value))
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(price)
}

function getStatusLabel(status: string) {
  const labels: Record<string, { text: string; color: string }> = {
    PENDING: { text: "Pendiente", color: "text-yellow-600" },
    PAID: { text: "Pagado", color: "text-blue-600" },
    SHIPPED: { text: "En tránsito", color: "text-blue-600" },
    DELIVERED: { text: "Entregado", color: "text-green-600" },
    CANCELLED: { text: "Cancelado", color: "text-red-600" },
  }
  return labels[status] || { text: status, color: "text-gray-600" }
}

export default function AccountPage() {
  const router = useRouter()
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    let mounted = true

    const loadData = async () => {
      try {
        const [userRes, ordersRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/orders?limit=5", { cache: "no-store" }),
        ])

        const userData = await userRes.json().catch(() => ({}))
        const ordersData = await ordersRes.json().catch(() => ({ orders: [] }))

        if (!userRes.ok || !userData?.user) {
          throw new Error(userData?.error ?? "No se pudo cargar la sesión")
        }

        if (mounted) {
          setUser(userData.user)
          setOrders(ordersData.orders || [])
          setError(null)
        }
      } catch (fetchError: any) {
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Mi <span className="font-serif italic text-accent">cuenta</span>
          </h1>
          <p className="text-muted-foreground">Gestiona tu información personal y pedidos</p>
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
                  <Link href="/account/orders" className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors">
                    <Package className="h-5 w-5" />
                    <span>Mis pedidos</span>
                  </Link>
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

            <Card>
              <CardHeader>
                <CardTitle>Pedidos recientes</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2].map((i) => (
                      <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-2">
                          <div className="h-4 bg-muted animate-pulse rounded w-24" />
                          <div className="h-3 bg-muted animate-pulse rounded w-32" />
                        </div>
                        <div className="space-y-2">
                          <div className="h-4 bg-muted animate-pulse rounded w-16" />
                          <div className="h-3 bg-muted animate-pulse rounded w-20" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : orders.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground mb-4">Aún no tienes pedidos</p>
                    <Button asChild variant="outline">
                      <Link href="/collections">Ver colecciones</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">#{order.id.slice(0, 8).toUpperCase()}</p>
                          <p className="text-sm text-muted-foreground">
                            {order.items.length} productos • {formatPrice(order.total)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-medium ${getStatusLabel(order.status).color}`}>
                            {getStatusLabel(order.status).text}
                          </p>
                          <p className="text-sm text-muted-foreground">{formatDate(order.placedAt)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <Button asChild variant="outline" className="w-full mt-4 bg-transparent">
                  <Link href="/account/orders">Ver todos los pedidos</Link>
                </Button>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6 text-center space-y-3">
                  <Package className="h-8 w-8 text-accent mx-auto" />
                  <h3 className="font-medium">Rastrear pedido</h3>
                  <Button variant="outline" size="sm">
                    Rastrear
                  </Button>
                </CardContent>
              </Card>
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