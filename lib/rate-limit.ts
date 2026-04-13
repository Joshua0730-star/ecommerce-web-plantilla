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
    limiter: Ratelimit.slidingWindow(10, "1 m"), // 10 requests por minuto por key
    analytics: true,
  })
  return limiter
}

export async function rateLimit(key: string) {
  const rl = getLimiter()
  if (!rl) return { allowed: true, reason: "no-limiter-configured" }
  const result = await rl.limit(key)
  return { allowed: result.success, remaining: result.remaining, reset: result.reset }
}
