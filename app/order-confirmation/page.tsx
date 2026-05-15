import { redirect } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle,
  XCircle,
  Clock,
  Package,
  Truck,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookies } from "@/lib/auth";

function formatCOP(amount: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(amount);
}

const PAYMENT_LABEL: Record<string, string> = {
  PENDING: "Pendiente",
  SUCCEEDED: "Pagado",
  FAILED: "Rechazado",
  REFUNDED: "Reembolsado",
};

const PAYMENT_BADGE: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  SUCCEEDED: "bg-green-100 text-green-700",
  FAILED: "bg-red-100 text-red-700",
  REFUNDED: "bg-blue-100 text-blue-700",
};

export default async function OrderConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; session_id?: string }>;
}) {
  const params = await searchParams;

  // If Stripe redirected here with a session_id, defer to the canonical page.
  if (params.session_id) {
    redirect(
      `/checkout/confirmation?session_id=${encodeURIComponent(params.session_id)}`,
    );
  }

  const orderId = params.order;
  if (!orderId) {
    // No real order context — send the user to the live orders dashboard.
    redirect("/account/orders");
  }

  const user = await getCurrentUserFromCookies();
  if (!user) {
    redirect(
      `/login?next=${encodeURIComponent(`/order-confirmation?order=${orderId}`)}`,
    );
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: {
      items: { include: { product: true } },
      payment: true,
      shippingAddress: true,
    },
  });

  if (!order) {
    redirect("/account/orders");
  }

  const orderNumber = order.id.slice(0, 8).toUpperCase();
  const isPaid =
    order.payment?.status === "SUCCEEDED" || order.status === "PAID";
  const isFailed =
    order.payment?.status === "FAILED" || order.status === "CANCELLED";
  const paymentStatus = order.payment?.status ?? "PENDING";
  const headlineIcon = isFailed ? XCircle : isPaid ? CheckCircle : Clock;
  const headlineIconBg = isFailed
    ? "bg-red-100"
    : isPaid
      ? "bg-green-100"
      : "bg-yellow-100";
  const headlineIconColor = isFailed
    ? "text-red-600"
    : isPaid
      ? "text-green-600"
      : "text-yellow-600";
  const headlineTitle = isFailed
    ? "Pedido cancelado"
    : isPaid
      ? "\u00a1Pago confirmado!"
      : "Pedido recibido";
  const headlineSubtitle = isFailed
    ? "El pago no pudo procesarse y el pedido fue cancelado."
    : isPaid
      ? "Tu pago se ha procesado correctamente. Estamos preparando tu pedido."
      : "Estamos verificando tu pago. Te notificaremos cuando se confirme.";

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto text-center space-y-8">
          {/* Status Icon */}
          <div
            className={`w-20 h-20 ${headlineIconBg} rounded-full flex items-center justify-center mx-auto`}
          >
            {(() => {
              const Icon = headlineIcon;
              return <Icon className={`h-12 w-12 ${headlineIconColor}`} />;
            })()}
          </div>

          {/* Status Message */}
          <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight">
              {headlineTitle}
            </h1>
            <p className="text-lg text-muted-foreground">{headlineSubtitle}</p>
          </div>

          {/* Order Details */}
          <Card>
            <CardHeader>
              <CardTitle>Detalles del pedido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-left">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Número de pedido:</span>
                <span className="font-mono font-medium">{orderNumber}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Estado del pago:</span>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wide ${
                    PAYMENT_BADGE[paymentStatus] ??
                    "bg-slate-100 text-slate-600"
                  }`}
                >
                  {PAYMENT_LABEL[paymentStatus] ?? paymentStatus}
                </span>
              </div>

              <Separator />

              <div className="space-y-2">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {item.product.name} × {item.quantity}
                    </span>
                    <span className="font-medium">
                      {formatCOP(Number(item.subtotal))}
                    </span>
                  </div>
                ))}
              </div>

              <Separator />

              <div className="flex justify-between text-base font-bold">
                <span>Total</span>
                <span>{formatCOP(Number(order.total))}</span>
              </div>

              {order.shippingAddress && (
                <>
                  <Separator />
                  <div className="text-sm space-y-0.5">
                    <p className="font-medium">Dirección de envío</p>
                    <p className="text-muted-foreground">
                      {order.shippingAddress.line1}
                      {order.shippingAddress.line2 &&
                        `, ${order.shippingAddress.line2}`}
                    </p>
                    <p className="text-muted-foreground">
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

          {/* Next Steps */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6 text-center space-y-3">
                <Mail className="h-8 w-8 text-accent mx-auto" />
                <h3 className="font-medium">Confirmación por email</h3>
                <p className="text-sm text-muted-foreground">
                  Te enviaremos un email con los detalles de tu pedido
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center space-y-3">
                <Package className="h-8 w-8 text-accent mx-auto" />
                <h3 className="font-medium">Preparación</h3>
                <p className="text-sm text-muted-foreground">
                  Empaquetaremos tu pedido con cuidado
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center space-y-3">
                <Truck className="h-8 w-8 text-accent mx-auto" />
                <h3 className="font-medium">Envío</h3>
                <p className="text-sm text-muted-foreground">
                  Te notificaremos cuando tu pedido esté en camino
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg">
              <Link href="/collections">Seguir comprando</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/account/orders">Ver mis pedidos</Link>
            </Button>
          </div>

          {/* Support */}
          <div className="pt-8 border-t border-border">
            <p className="text-sm text-muted-foreground">
              ¿Necesitas ayuda?{" "}
              <Link href="/contact" className="text-accent hover:underline">
                Contáctanos
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
