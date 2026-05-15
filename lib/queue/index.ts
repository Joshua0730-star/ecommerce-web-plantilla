import { Queue, Worker } from "bullmq"
import Redis from "ioredis"
import { log } from "@/lib/logger"

let _connection: Redis | null = null
let _orderQueue: Queue | null = null
let _emailQueue: Queue | null = null
let _analyticsQueue: Queue | null = null

function getRedisConnection(): Redis {
  if (_connection) return _connection

  const upstashTcpUrl = process.env.UPSTASH_REDIS_TCP_URL
  const upstashTcpToken = process.env.UPSTASH_REDIS_TCP_TOKEN
  const localHost = process.env.REDIS_HOST || "localhost"
  const localPort = parseInt(process.env.REDIS_PORT || "6379")
  const localPassword = process.env.REDIS_PASSWORD

  if (upstashTcpUrl && upstashTcpToken) {
    try {
      const redisUrl = new URL(upstashTcpUrl)
      _connection = new Redis(redisUrl.hostname, {
        port: parseInt(redisUrl.port || "6379"),
        password: upstashTcpToken,
        tls: redisUrl.protocol === "rediss:",
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        retryStrategy: (times) => Math.min(times * 100, 3000),
        reconnectOnError: (err) => {
          log.warn("Redis reconnect on error", { error: err.message })
          return true
        },
        lazyConnect: true,
      })
      log.info("BullMQ using Upstash Redis TCP", { host: redisUrl.hostname })
      return _connection
    } catch (err) {
      log.error("Failed to parse UPSTASH_REDIS_TCP_URL", { error: (err as Error).message })
    }
  }

  log.info("BullMQ using local Redis", { host: localHost, port: localPort })
  _connection = new Redis({
    host: localHost,
    port: localPort,
    password: localPassword || undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: true,
  })
  return _connection
}

function getOrderQueue(): Queue {
  if (!_orderQueue) {
    _orderQueue = new Queue("orders", { connection: getRedisConnection() })
  }
  return _orderQueue
}

function getEmailQueue(): Queue {
  if (!_emailQueue) {
    _emailQueue = new Queue("emails", { connection: getRedisConnection() })
  }
  return _emailQueue
}

function getAnalyticsQueue(): Queue {
  if (!_analyticsQueue) {
    _analyticsQueue = new Queue("analytics", { connection: getRedisConnection() })
  }
  return _analyticsQueue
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

export async function enqueueOrderProcessing(data: OrderJobData) {
  try {
    const queue = getOrderQueue()
    const job = await queue.add("process-order", data, {
      priority: 10,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: { age: 3600 },
      removeOnFail: { age: 86400 },
    })
    log.info(`Order job enqueued`, { jobId: job.id, orderId: data.orderId })
    return { success: true, jobId: job.id }
  } catch (error) {
    log.error("Failed to enqueue order processing", {
      orderId: data.orderId,
      error: (error as Error).message,
    })
    return { success: false, error: (error as Error).message }
  }
}

export async function enqueueEmail(data: EmailJobData) {
  try {
    const queue = getEmailQueue()
    const job = await queue.add("send-email", data, {
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: { age: 3600 },
    })
    return { success: true, jobId: job.id }
  } catch (error) {
    log.error("Failed to enqueue email", {
      to: data.to,
      error: (error as Error).message,
    })
    return { success: false, error: (error as Error).message }
  }
}

export async function enqueueAnalytics(data: AnalyticsJobData) {
  try {
    const queue = getAnalyticsQueue()
    await queue.add("track-event", data, {
      attempts: 2,
      removeOnComplete: true,
    })
    return { success: true }
  } catch (error) {
    log.error("Failed to enqueue analytics", {
      event: data.event,
      error: (error as Error).message,
    })
    return { success: false, error: (error as Error).message }
  }
}

export function createOrderWorker() {
  const connection = getRedisConnection()
  return new Worker<OrderJobData>(
    "orders",
    async (job) => {
      log.info(`Processing order job ${job.id}`, { orderId: job.data.orderId })
      await Promise.allSettled([
        processOrderConfirmation(job.data),
        processInventoryAudit(job.data),
        processAnalytics(job.data),
      ])
      return { success: true, orderId: job.data.orderId }
    },
    { connection, concurrency: 5 }
  )
}

export function createEmailWorker() {
  const connection = getRedisConnection()
  return new Worker<EmailJobData>(
    "emails",
    async (job) => {
      await sendEmail(job.data)
      return { success: true }
    },
    { connection, concurrency: 3 }
  )
}

async function processOrderConfirmation(data: OrderJobData) {
  log.info("Sending order confirmation email", { orderId: data.orderId, email: data.email })
}

async function processInventoryAudit(data: OrderJobData) {
  log.info("Syncing inventory audit", { orderId: data.orderId })
}

async function processAnalytics(data: OrderJobData) {
  log.info("Tracking analytics event", { orderId: data.orderId })
}

async function sendEmail(data: EmailJobData) {
  log.info("Sending email", { to: data.to, template: data.template })
}