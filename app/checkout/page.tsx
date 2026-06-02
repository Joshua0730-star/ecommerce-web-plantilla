import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCartItems, checkoutAuthCheck } from "@/app/actions/cart";
import { getCurrentUserFromCookies } from "@/lib/auth";
import { ShippingForm } from "@/components/checkout/shipping-form";
import { PaymentSummary } from "@/components/checkout/payment-summary";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ canceled?: string }>;
}) {
  const params = await searchParams;

  const items = await getCartItems();
  if (items.length === 0) {
    redirect("/cart");
  }

  await checkoutAuthCheck();
  const user = await getCurrentUserFromCookies();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-accent">
            Inicio
          </Link>
          <span>/</span>
          <Link href="/cart" className="hover:text-accent">
            Carrito
          </Link>
          <span>/</span>
          <span className="text-foreground">Checkout</span>
        </nav>

        <Button variant="ghost" asChild className="mb-6">
          <Link href="/cart">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver al carrito
          </Link>
        </Button>

        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Lock className="h-5 w-5 text-accent" />
            <span className="text-sm text-muted-foreground">
              Checkout seguro
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Finalizar{" "}
            <span className="font-serif italic text-accent">compra</span>
          </h1>
        </div>

        {params.canceled && (
          <div className="mb-6 p-4 border border-yellow-300 bg-yellow-50 dark:bg-yellow-950/30 dark:border-yellow-800 rounded-lg text-center">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              El pago fue cancelado. Puedes intentarlo de nuevo cuando quieras.
            </p>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-card border border-border rounded-lg p-6">
              <ShippingForm
                defaultEmail={user?.email}
                defaultName={user?.name ?? undefined}
              />
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-8 space-y-4">
              <PaymentSummary items={items} />

              <div className="flex items-center gap-2 justify-center text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  Pagos procesados de forma segura por Wompi (Nequi, PSE,
                  tarjetas)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
