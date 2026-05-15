import { Redis } from "@upstash/redis"
import { log } from "@/lib/logger"

let _redis: Redis | null = null

export function getRedisClient(): Redis {
  if (_redis) return _redis

  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!url || !token) {
    log.warn("UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN not set, using fallback")
    return null as any
  }

  _redis = new Redis({ url, token })
  return _redis
}

export const redis = new Proxy({} as Redis, {
  get(_target, prop) {
    const client = getRedisClient()
    if (!client) return () => Promise.resolve(null)
    const value = (client as any)[prop]
    if (typeof value === "function") {
      return (...args: any[]) => value.apply(client, args)
    }
    return value
  },
})
