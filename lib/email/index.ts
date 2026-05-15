import { log, instrument } from "@/lib/logger"
import { sendEmail, sendRaw } from "./send"
import { buildOrderConfirmationEmail, buildAbandonedCartEmail, buildOrderStatusEmail } from "./templates"
import type { OrderEmailData, AbandonedCartEmailData } from "./types"

export { sendEmail, sendRaw } from "./send"
export { getResendClient, getEmailFrom, getAppUrl } from "./client"
export type { EmailResult, SendEmailOptions, OrderEmailData, AbandonedCartEmailData, OrderItem } from "./types"

export async function sendOrderConfirmation(data: OrderEmailData): Promise<boolean> {
  const timer = instrument("email.sendOrderConfirmation", { orderId: data.orderId }).start()

  try {
    const { html, text, subject } = buildOrderConfirmationEmail(data)

    const ok = await sendEmail({
      to: data.customerEmail,
      subject,
      html,
      text,
    })

    if (!ok) {
      log.error("Order confirmation email failed", { orderId: data.orderId })
    }

    return timer.success(ok)
  } catch (error) {
    log.error("Failed to build order confirmation email", {
      orderId: data.orderId,
      error: (error as Error).message,
    })
    return timer.error(error as Error)
  }
}

export async function sendAbandonedCartEmail(
  email: string,
  data: AbandonedCartEmailData
): Promise<boolean> {
  const timer = instrument("email.sendAbandonedCart", { cartId: data.cartId }).start()

  try {
    const { html, subject } = buildAbandonedCartEmail(data)

    return timer.success(
      await sendEmail({ to: email, subject, html })
    )
  } catch (error) {
    return timer.error(error as Error)
  }
}

export async function sendOrderStatusUpdate(data: {
  orderId: string
  orderNumber: string
  customerName?: string
  customerEmail: string
  status: string
  total: number
  items: { productName: string; quantity: number }[]
}): Promise<boolean> {
  const timer = instrument("email.sendOrderStatusUpdate", { orderId: data.orderId, status: data.status }).start()

  try {
    const { html, text, subject } = buildOrderStatusEmail(data)

    const ok = await sendEmail({
      to: data.customerEmail,
      subject,
      html,
      text,
    })

    if (!ok) {
      log.error("Order status update email failed", { orderId: data.orderId, status: data.status })
    }

    return timer.success(ok)
  } catch (error) {
    log.error("Failed to build order status update email", {
      orderId: data.orderId,
      status: data.status,
      error: (error as Error).message,
    })
    return timer.error(error as Error)
  }
}

export async function verifyResendConnection(): Promise<boolean> {
  const timer = instrument("email.verifyConnection").start()
  try {
    const { getResendClient } = await import("./client")
    const resend = getResendClient()
    const { data, error } = await resend.domains.list()

    if (error) {
      log.error("Resend connection failed", { error: error.message })
      return timer.success(false)
    }

    log.info("Resend connection verified")
    return timer.success(true)
  } catch (error) {
    log.error("Resend connection failed", { error: (error as Error).message })
    return timer.error(error as Error)
  }
}
