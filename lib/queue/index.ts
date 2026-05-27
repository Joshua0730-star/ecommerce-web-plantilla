import { Client } from "@upstash/qstash"
import { log } from "@/lib/logger"

let _client: Client | null = null

function getQStashClient(): Client | null {
  if (_client) return _client
  const token = process.env.QSTASH_TOKEN
  if (!token) return null
  _client = new Client({ token })
  return _client
}

function getBaseUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)
  if (!url) {
    throw new Error("NEXT_PUBLIC_APP_URL or VERCEL_URL must be set to enqueue jobs")
  }
  return url.replace(/\/$/, "")
}

export interface OrderJobData {
  orderId: string
  userId: string
  email: string
  orderNumber: string
  totalAmount: number
  items: Array<{
    productName: string
    quantity: number
    price: number
  }>
}

export interface EmailJobData {
  to: string
  subject: string
  template: string
  data: Record<string, unknown>
}

export interface AnalyticsJobData {
  event: string
  properties: Record<string, unknown>
  userId?: string
}

type EnqueueResult = { success: true; jobId?: string } | { success: false; error: string }

async function publish(
  path: string,
  body: unknown,
  opts: { retries?: number; delaySeconds?: number } = {}
): Promise<EnqueueResult> {
  const client = getQStashClient()
  const baseUrl = getBaseUrl()
  const url = `${baseUrl}${path}`

  // Fallback: if QStash isn't configured (e.g. local dev) and the target is on
  // localhost, invoke the handler in-process instead of going through QStash.
  if (!client) {
    if (baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1")) {
      try {
        const handler = await resolveLocalHandler(path)
        if (handler) {
          // Fire-and-forget so callers stay non-blocking, mirroring queue semantics.
          void handler(body).catch((err) =>
            log.error("Local job handler failed", { path, error: (err as Error).message })
          )
          return { success: true }
        }
      } catch (err) {
        log.error("Local job dispatch failed", { path, error: (err as Error).message })
      }
    }
    log.warn("QSTASH_TOKEN not set; job not enqueued", { path })
    return { success: false, error: "QSTASH_TOKEN not configured" }
  }

  try {
    const res = await client.publishJSON({
      url,
      body,
      retries: opts.retries ?? 3,
      delay: opts.delaySeconds,
    })
    return { success: true, jobId: (res as { messageId?: string }).messageId }
  } catch (error) {
    const message = (error as Error).message
    log.error("QStash publish failed", { path, error: message })
    return { success: false, error: message }
  }
}

async function resolveLocalHandler(
  path: string
): Promise<((body: unknown) => Promise<unknown>) | null> {
  switch (path) {
    case "/api/jobs/order": {
      const mod = await import("@/lib/jobs/order")
      return (body) => mod.processOrderJob(body as OrderJobData)
    }
    case "/api/jobs/email": {
      const mod = await import("@/lib/jobs/email")
      return (body) => mod.processEmailJob(body as EmailJobData)
    }
    case "/api/jobs/analytics": {
      const mod = await import("@/lib/jobs/analytics")
      return (body) => mod.processAnalyticsJob(body as AnalyticsJobData)
    }
    default:
      return null
  }
}

export async function enqueueOrderProcessing(data: OrderJobData): Promise<EnqueueResult> {
  const result = await publish("/api/jobs/order", data, { retries: 3 })
  if (result.success) {
    log.info("Order job enqueued", { jobId: result.jobId, orderId: data.orderId })
  }
  return result
}

export async function enqueueEmail(data: EmailJobData): Promise<EnqueueResult> {
  return publish("/api/jobs/email", data, { retries: 3 })
}

export async function enqueueAnalytics(data: AnalyticsJobData): Promise<EnqueueResult> {
  return publish("/api/jobs/analytics", data, { retries: 2 })
}
