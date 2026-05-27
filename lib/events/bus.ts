/**
 * In-process event bus using EventEmitter.
 *
 * In a serverless environment (Vercel), cross-process pub/sub via Redis
 * is not practical because SSE connections are ephemeral and bound to a
 * single instance. This module delivers events within the same process,
 * which covers the common case where the producer and consumer requests
 * hit the same instance (likely for short-lived operations).
 */
import { EventEmitter } from "node:events"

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

export async function publishUserEvent(userId: string, event: AccountEvent) {
  const channel = `account:${userId}`
  localEmitter.emit(channel, event)
}

export function subscribeUserEvents(
  userId: string,
  handler: (event: AccountEvent) => void
): () => void {
  const channel = `account:${userId}`
  localEmitter.on(channel, handler)
  return () => {
    localEmitter.off(channel, handler)
  }
}
