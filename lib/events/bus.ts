/**
 * Event bus for cross-process pub/sub.
 *
 * Strategy:
 * - In long-running Node (e.g. local dev, custom server), uses Redis pub/sub
 *   via ioredis when available so multiple instances share events.
 * - Falls back to an in-process EventEmitter when Redis is not configured
 *   (still useful for single-instance dev / preview environments).
 *
 * Consumers (e.g. SSE endpoints) subscribe to a topic; producers (webhooks,
 * mutating routes) publish JSON-serialisable payloads. This avoids polling.
 */
import { EventEmitter } from "node:events"
import IORedis, { type Redis as IORedisClient } from "ioredis"
import { log } from "@/lib/logger"

type AccountEvent =
  | {
    type: "order.updated"
    orderId: string
    status: string
    paymentStatus?: string
    paidAt?: string | null
    cancelledAt?: string | null
    error?: string | null
  }
  | { type: "order.created"; orderId: string }
  | { type: "profile.updated"; name?: string }

export type { AccountEvent }

const localEmitter = new EventEmitter()
localEmitter.setMaxListeners(1000)

let publisher: IORedisClient | null = null
let subscriber: IORedisClient | null = null
let bridgeStarted = false

function buildRedisClient(): IORedisClient | null {
  const upstashTcpUrl = process.env.UPSTASH_REDIS_TCP_URL
  const upstashTcpToken = process.env.UPSTASH_REDIS_TCP_TOKEN
  const localHost = process.env.REDIS_HOST
  const localPort = process.env.REDIS_PORT

  try {
    if (upstashTcpUrl && upstashTcpToken) {
      const u = new URL(upstashTcpUrl)
      return new IORedis(u.hostname, {
        port: parseInt(u.port || "6379"),
        password: upstashTcpToken,
        tls: u.protocol === "rediss:" ? {} : undefined,
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        lazyConnect: true,
      })
    }
    if (localHost) {
      return new IORedis({
        host: localHost,
        port: parseInt(localPort || "6379"),
        password: process.env.REDIS_PASSWORD || undefined,
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        lazyConnect: true,
      })
    }
  } catch (err) {
    log.warn("event-bus: failed to build redis client", { error: (err as Error).message })
  }
  return null
}

function ensureBridge() {
  if (bridgeStarted) return
  bridgeStarted = true

  publisher = buildRedisClient()
  subscriber = buildRedisClient()

  if (!subscriber) return

  subscriber
    .psubscribe("account:*")
    .catch((err) => log.warn("event-bus: psubscribe failed", { error: err.message }))

  subscriber.on("pmessage", (_pattern, channel, message) => {
    try {
      const userId = channel.split(":")[1]
      if (!userId) return
      const data = JSON.parse(message) as AccountEvent
      localEmitter.emit(`account:${userId}`, data)
    } catch (err) {
      log.warn("event-bus: invalid pubsub payload", { error: (err as Error).message })
    }
  })

  subscriber.on("error", (err) => {
    log.warn("event-bus subscriber error", { error: err.message })
  })
}

export async function publishUserEvent(userId: string, event: AccountEvent) {
  ensureBridge()
  const channel = `account:${userId}`
  if (publisher) {
    try {
      await publisher.publish(channel, JSON.stringify(event))
      return
    } catch (err) {
      log.warn("event-bus: redis publish failed, falling back", { error: (err as Error).message })
    }
  }
  // Fallback: same-process delivery only.
  localEmitter.emit(channel, event)
}

export function subscribeUserEvents(
  userId: string,
  handler: (event: AccountEvent) => void
): () => void {
  ensureBridge()
  const channel = `account:${userId}`
  localEmitter.on(channel, handler)
  return () => {
    localEmitter.off(channel, handler)
  }
}
