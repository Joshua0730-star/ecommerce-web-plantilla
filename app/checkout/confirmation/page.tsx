import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { ConfirmationClient } from "./confirmation-client"

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; id?: string }>
}) {
  const params = await searchParams
  const orderId = params.orderId
  const transactionId = params.id // Wompi adjunta ?id=<txId> al redirect

  if (!orderId) redirect("/")

  const user = await getCurrentUserFromCookies()
  if (!user) redirect("/login")

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: {
      items: { include: { product: true } },
      shippingAddress: true,
      payment: true,
    },
  })
  if (!order) redirect("/")

  return (
    <ConfirmationClient
      order={{
        id: order.id,
        total: Number(order.total),
        status: order.status,
        paymentStatus: order.payment?.status ?? "PENDING",
        items: order.items.map((it) => ({
          id: it.id,
          name: it.product.name,
          quantity: it.quantity,
          subtotal: Number(it.subtotal),
        })),
        shippingAddress: order.shippingAddress
          ? {
              line1: order.shippingAddress.line1,
              line2: order.shippingAddress.line2 ?? null,
              city: order.shippingAddress.city,
              state: order.shippingAddress.state ?? null,
              postalCode: order.shippingAddress.postalCode ?? null,
            }
          : null,
      }}
      transactionId={transactionId}
    />
  )
}
