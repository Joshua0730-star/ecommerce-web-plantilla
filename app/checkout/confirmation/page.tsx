import { redirect } from "next/navigation"
import Link from "next/link"
import { CheckCircle2, Package, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { prisma } from "@/lib/prisma"
import { stripe } from "@/lib/stripe"
import { getCurrentUserFromCookies } from "@/lib/auth"

function formatCOP(amount: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(amount)
}

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>
}) {
  const params = await searchParams

  if (!params.session_id) {
    redirect("/")
  }

  const user = await getCurrentUserFromCookies()
  if (!user) {
    redirect("/login")
  }

  let session = null
  let order = null
  let sessionError = null

  try {
    session = await stripe.checkout.sessions.retrieve(params.session_id)
  } catch (err) {
    sessionError = (err as Error).message
  }

  if (!session || sessionError) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold tracking-tight mb-2">Verificando tu pago...</h1>
            <p className="text-muted-foreground">Si el problema persiste, contacta soporte con tu ID de sesi\u00f3n.</p>
            {params.session_id && (
              <p className="text-xs text-muted-foreground mt-2 font-mono">Session: {params.session_id}</p>
            )}
            {sessionError && (
              <p className="text-xs text-red-500 mt-2">Error: {sessionError}</p>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (session.metadata?.userId !== user.id) {
    redirect("/")
  }

  const orderId = session.metadata?.orderId
  if (orderId) {
    try {
      order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          items: { include: { product: true } },
          shippingAddress: true,
          payment: true,
        },
      })
    } catch (err) {
      console.error("Failed to fetch order:", err)
    }
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold tracking-tight mb-2">Pedido encontrado</h1>
            <p className="text-muted-foreground">El pedido est\u00e1 siendo procesado. Recibir\u00e1s un email de confirmaci\u00f3n pronto.</p>
          </div>
          <div className="flex justify-center">
            <Button asChild>
              <Link href="/account/orders">Ver mis pedidos</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const isPaid = order.payment?.status === "SUCCEEDED" || order.status === "PAID"

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 mb-4">
            <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            {isPaid ? "¡Pago exitoso!" : "Pedido recibido"}
          </h1>
          <p className="text-muted-foreground">
            {isPaid
              ? "Tu pago ha sido procesado correctamente."
              : "Estamos verificando tu pago. Te notificaremos cuando se confirme."}
          </p>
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
              <span className="font-mono font-medium">
                {order.id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Estado</span>
              <span
                className={`font-medium ${
                  isPaid ? "text-green-600" : "text-yellow-600"
                }`}
              >
                {isPaid ? "Pagado" : "Pendiente"}
              </span>
            </div>

            <Separator />

            <div className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>
                    {item.product.name} × {item.quantity}
                  </span>
                  <span>{formatCOP(Number(item.subtotal))}</span>
                </div>
              ))}
            </div>

            <Separator />

            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span>{formatCOP(Number(order.total))}</span>
            </div>

            {order.shippingAddress && (
              <>
                <Separator />
                <div>
                  <p className="text-sm font-medium mb-1">Dirección de envío</p>
                  <p className="text-sm text-muted-foreground">
                    {order.shippingAddress.line1}
                    {order.shippingAddress.line2 &&
                      `, ${order.shippingAddress.line2}`}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {order.shippingAddress.city}
                    {order.shippingAddress.state &&
                      `, ${order.shippingAddress.state}`}
                    {order.shippingAddress.postalCode &&
                      ` ${order.shippingAddress.postalCode}`}
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild>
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
