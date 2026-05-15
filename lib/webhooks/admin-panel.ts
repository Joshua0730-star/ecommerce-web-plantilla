import { createHmac } from "crypto"
import { log } from "@/lib/logger"

export type AdminEventType =
  | "notification.created"
  | "notification.read"
  | "order.created"
  | "order.updated"
  | "inventory.updated"
  | "product.created"
  | "product.updated"
  | "product.deleted"
  | "review.created"
  | "review.updated"
  | "user.registered"

export interface AdminWebhookPayload {
  type: AdminEventType
  data?: Record<string, unknown>
  /**
   * If provided, the admin panel will create a Notification row with these
   * fields and broadcast `notification.created` in addition to the main event.
   */
  persist?: {
    title: string
    message: string
    notificationType: "ORDER" | "USER" | "INVENTORY" | "SYSTEM"
    link?: string
  }
}

function getConfig(): { url: string; secret: string } | null {
  const url = process.env.ADMIN_PANEL_URL
  const secret = process.env.ADMIN_PANEL_WEBHOOK_SECRET
  if (!url || !secret) return null
  return { url: url.replace(/\/$/, ""), secret }
}

function sign(body: string, secret: string): string {
  return "sha256=" + createHmac("sha256", secret).update(body).digest("hex")
}

/**
 * Send a signed webhook to the admin panel. Fails silently (logs only)
 * because admin notifications are best-effort and must never break the
 * primary business flow.
 */
export async function notifyAdminPanel(payload: AdminWebhookPayload): Promise<void> {
  const cfg = getConfig()
  if (!cfg) {
    log.warn("Admin webhook skipped: ADMIN_PANEL_URL/ADMIN_PANEL_WEBHOOK_SECRET not set", {
      type: payload.type,
    })
    return
  }

  const body = JSON.stringify(payload)
  const signature = sign(body, cfg.secret)

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)

    const res = await fetch(`${cfg.url}/api/webhooks/notify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Signature": signature,
      },
      body,
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!res.ok) {
      log.warn("Admin webhook responded non-OK", {
        type: payload.type,
        status: res.status,
      })
    }
  } catch (err) {
    log.warn("Admin webhook delivery failed", {
      type: payload.type,
      error: (err as Error).message,
    })
  }
}
