"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CheckCircle2, Clock, XCircle, Package, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

function formatCOP(amount: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(amount)
}

type Order = {
  id: string
  total: number
  status: string
  paymentStatus: string
  items: { id: string; name: string; quantity: number; subtotal: number }[]
  shippingAddress: {
    line1: string
    line2: string | null
    city: string
    state: string | null
    postalCode: string | null
  } | null
}

type LiveStatus = "pending" | "approved" | "declined"

export function ConfirmationClient({
  order: initialOrder,
  transactionId,
}: {
  order: Order
  transactionId?: string
}) {
  const [order, setOrder] = useState(initialOrder)
  const [status, setStatus] = useState<LiveStatus>(
    initialOrder.paymentStatus === "SUCCEEDED"
      ? "approved"
      : initialOrder.paymentStatus === "FAILED"
        ? "declined"
        : "pending",
  )

  // SSE: escucha eventos de pago en vivo (publicados por el webhook de Wompi)
  useEffect(() => {
    if (status !== "pending") return
    const es = new EventSource("/api/account/events")
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === "order.updated" && data.orderId === order.id) {
          if (data.paymentStatus === "SUCCEEDED") {
            setStatus("approved")
            setOrder((o) => ({ ...o, status: "PAID", paymentStatus: "SUCCEEDED" }))
          } else if (data.paymentStatus === "FAILED") {
            setStatus("declined")
            setOrder((o) => ({ ...o, status: "CANCELLED", paymentStatus: "FAILED" }))
          }
        }
      } catch {}
    }
    es.onerror = () => {
      // El servidor cierra al final; el polling abajo cubre el caso
    }
    return () => es.close()
  }, [order.id, status])

  // Polling de respaldo (por si SSE no llega y el webhook tarda)
  useEffect(() => {
    if (status !== "pending") return
    let cancelled = false
    let attempts = 0

    const tick = async () => {
      if (cancelled || attempts > 12) return // ~1 min
      attempts++
      try {
        const res = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: order.id, transactionId }),
        })
        const data = await res.json()
        if (data.status === "approved") {
          setStatus("approved")
          setOrder((o) => ({ ...o, status: "PAID", paymentStatus: "SUCCEEDED" }))
          return
        }
        if (data.status === "declined") {
          setStatus("declined")
          setOrder((o) => ({ ...o, status: "CANCELLED", paymentStatus: "FAILED" }))
          return
        }
      } catch {}
      setTimeout(tick, 5000)
    }

    setTimeout(tick, 3000)
    return () => {
      cancelled = true
    }
  }, [order.id, transactionId, status])

  const Icon = status === "approved" ? CheckCircle2 : status === "declined" ? XCircle : Clock
  const iconColor =
    status === "approved"
      ? "text-green-600 dark:text-green-400"
      : status === "declined"
        ? "text-red-600 dark:text-red-400"
        : "text-yellow-600 dark:text-yellow-400"
  const iconBg =
    status === "approved"
      ? "bg-green-100 dark:bg-green-900/30"
      : status === "declined"
        ? "bg-red-100 dark:bg-red-900/30"
        : "bg-yellow-100 dark:bg-yellow-900/30"

  const heading =
    status === "approved"
      ? "¡Pago exitoso!"
      : status === "declined"
        ? "Pago rechazado"
        : "Verificando tu pago..."
  const subtitle =
    status === "approved"
      ? "Tu pago fue procesado correctamente."
      : status === "declined"
        ? "El pago fue rechazado o la transacción expiró. Puedes intentar de nuevo."
        : "Estamos confirmando tu pago con Wompi. Esto puede tomar unos segundos."

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="text-center mb-8">
          <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${iconBg}`}>
            <Icon className={`h-8 w-8 ${iconColor}`} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">{heading}</h1>
          <p className="text-muted-foreground">{subtitle}</p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Detalles del pedido
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Número de pedido</span>
              <span className="font-mono font-medium">{order.id.slice(0, 8).toUpperCase()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Estado</span>
              <span className={`font-medium ${iconColor}`}>
                {status === "approved" ? "Pagado" : status === "declined" ? "Rechazado" : "Pendiente"}
              </span>
            </div>

            <Separator />

            <div className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span>{formatCOP(item.subtotal)}</span>
                </div>
              ))}
            </div>

            <Separator />

            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span>{formatCOP(order.total)}</span>
            </div>

            {order.shippingAddress && (
              <>
                <Separator />
                <div>
                  <p className="text-sm font-medium mb-1">Dirección de envío</p>
                  <p className="text-sm text-muted-foreground">
                    {order.shippingAddress.line1}
                    {order.shippingAddress.line2 && `, ${order.shippingAddress.line2}`}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {order.shippingAddress.city}
                    {order.shippingAddress.state && `, ${order.shippingAddress.state}`}
                    {order.shippingAddress.postalCode && ` ${order.shippingAddress.postalCode}`}
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {status === "declined" && (
            <Button asChild>
              <Link href={`/checkout?retry=${order.id}`}>Reintentar pago</Link>
            </Button>
          )}
          <Button asChild variant={status === "declined" ? "outline" : "default"}>
            <Link href="/account/orders">
              Ver mis pedidos
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/products">Seguir comprando</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
