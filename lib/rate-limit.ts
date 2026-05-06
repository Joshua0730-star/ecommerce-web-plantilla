import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"

let limiter: Ratelimit | null = null

function getLimiter() {
  if (limiter) return limiter
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  limiter = new Ratelimit({
    redis: new Redis({ url, token }),
    limiter: Ratelimit.slidingWindow(20, "1 m"),
    analytics: true,
  })
  return limiter
}

export async function rateLimit(key: string) {
  const rl = getLimiter()
  if (!rl) return { allowed: true, reason: "no-limiter-configured" }
  const result = await rl.limit(key)
  return {
    allowed: result.success,
    remaining: result.remaining,
    reset: result.reset,
    limit: 10,
  }
}

export const rateLimits = {
  auth: { limit: 10, window: "1 m" },
  read: { limit: 100, window: "1 m" },
  write: { limit: 20, window: "1 m" },
  checkout: { limit: 5, window: "1 m" },
  search: { limit: 30, window: "1 m" },
}

export async function getRateLimited(
  identifier: string,
  tier: keyof typeof rateLimits = "read"
) {
  const config = rateLimits[tier]
  const key = `${tier}:${identifier}`

  const rl = getLimiter()
  if (!rl) return { success: true }

  const result = await rl.limit(key)

  return {
    success: result.success,
    remaining: result.remaining,
    reset: result.reset,
    limit: config.limit,
  }
}