import { Worker, Job } from "bullmq"
import Redis from "ioredis"
import pino from "pino"
import { PrismaClient } from "@prisma/client"

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  transport: process.env.NODE_ENV === "development"
    ? { target: "pino-pretty", options: { colorize: true } }
    : undefined,
})

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
})

function getRedisConnection() {
  const upstashTcpUrl = process.env.UPSTASH_REDIS_TCP_URL
  const upstashTcpToken = process.env.UPSTASH_REDIS_TCP_TOKEN
  const localHost = process.env.REDIS_HOST || "localhost"
  const localPort = parseInt(process.env.REDIS_PORT || "6379")
  const localPassword = process.env.REDIS_PASSWORD

  if (upstashTcpUrl && upstashTcpToken) {
    logger.info("Worker using Upstash Redis TCP")
    try {
      const redisUrl = new URL(upstashTcpUrl)
      return new Redis(redisUrl.hostname, {
        port: parseInt(redisUrl.port || "6379"),
        password: upstashTcpToken,
        tls: redisUrl.protocol === "rediss:",
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        retryStrategy: (times) => Math.min(times * 100, 3000),
        reconnectOnError: (err) => {
          logger.warn("Redis reconnect on error", { error: err.message })
          return true
        },
      })
    } catch (err) {
      logger.error("Failed to parse UPSTASH_REDIS_TCP_URL", { error: (err as Error).message })
    }
  }

  logger.info("Worker using local Redis", { host: localHost, port: localPort })
  return new Redis({
    host: localHost,
    port: localPort,
    password: localPassword || undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  })
}

const connection = getRedisConnection()

interface OrderJobData {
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

interface EmailJobData {
  to: string
  subject: string
  template: string
  data: Record<string, unknown>
}

logger.info("Starting CAP-BROS Worker...")

async function sendOrderConfirmationEmail(data: OrderJobData) {
  logger.info(`[Email] Sending order confirmation for ${data.orderId}`)

  const nodemailer = require("nodemailer")
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "localhost",
    port: parseInt(process.env.SMTP_PORT || "25"),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    } : undefined,
  })

  const itemsHtml = data.items
    .map(item => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.productName}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">$${item.price.toLocaleString("es-CO")}</td>
      </tr>
    `)
    .join("")

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Confirmación de Pedido - ${data.orderNumber}</title>
    </head>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #1a1a2e; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; color: #e94560;">CAP-BROS</h1>
        <p style="margin: 10px 0 0 0;">¡Gracias por tu compra!</p>
      </div>
      <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px;">
        <h2 style="color: #333; margin-top: 0;">Pedido #${data.orderNumber}</h2>
        <p>Tu pedido ha sido recibido y está siendo procesado.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr style="background: #eee;">
              <th style="padding: 10px; text-align: left;">Producto</th>
              <th style="padding: 10px; text-align: center;">Cantidad</th>
              <th style="padding: 10px; text-align: right;">Precio</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="padding: 10px; text-align: right; font-weight: bold;">Total:</td>
              <td style="padding: 10px; text-align: right; font-weight: bold;">$${data.totalAmount.toLocaleString("es-CO")}</td>
            </tr>
          </tfoot>
        </table>
        <p style="color: #666; font-size: 0.9em;">¿Preguntas? Contáctanos en soporte@capbros.com</p>
      </div>
    </body>
    </html>
  `

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "CAP-BROS <noreply@capbros.com>",
    to: data.email,
    subject: `Pedido #${data.orderNumber} - Confirmación CAP-BROS`,
    html,
  })

  logger.info(`[Email] Order confirmation sent to ${data.email}`)
}

async function syncInventoryAudit(orderId: string) {
  logger.info(`[Inventory] Audit sync for order ${orderId}`)

  await prisma.auditLog.create({
    data: {
      action: "INVENTORY_SYNCED",
      metadata: JSON.stringify({ orderId, syncedAt: new Date().toISOString() }),
    },
  })

  logger.info(`[Inventory] Audit sync completed for order ${orderId}`)
}

async function trackAnalytics(data: OrderJobData) {
  logger.info(`[Analytics] Tracking order_completed for ${data.orderId}`)

  await prisma.auditLog.create({
    data: {
      action: "ANALYTICS_ORDER",
      metadata: JSON.stringify({
        event: "order_completed",
        orderId: data.orderId,
        userId: data.userId,
        revenue: data.totalAmount,
      }),
    },
  })

  logger.info(`[Analytics] Order tracked: ${data.orderId}`)
}

const orderWorker = new Worker<OrderJobData>(
  "orders",
  async (job: Job<OrderJobData>) => {
    const startTime = Date.now()
    logger.info(`[Worker] Processing order job ${job.id} for order ${job.data.orderId}`)

    try {
      await Promise.allSettled([
        sendOrderConfirmationEmail(job.data),
        syncInventoryAudit(job.data.orderId),
        trackAnalytics(job.data),
      ])

      const duration = Date.now() - startTime
      logger.info(`[Worker] Order job ${job.id} completed in ${duration}ms`)

      return { success: true, orderId: job.data.orderId, duration }
    } catch (error) {
      logger.error(`[Worker] Order job ${job.id} failed: ${error}`)
      throw error
    }
  },
  {
    connection,
    concurrency: 5,
  }
)

orderWorker.on("completed", (job) => {
  logger.info(`[Worker] Job ${job.id} completed successfully`)
})

orderWorker.on("failed", (job, err) => {
  logger.error(`[Worker] Job ${job?.id} failed: ${err.message}`)
})

orderWorker.on("error", (err) => {
  logger.error(`[Worker] Worker error: ${err.message}`)
})

const emailWorker = new Worker<EmailJobData>(
  "emails",
  async (job: Job<EmailJobData>) => {
    logger.info(`[Email Worker] Processing email job ${job.id} to ${job.data.to}`)

    const nodemailer = require("nodemailer")
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "localhost",
      port: parseInt(process.env.SMTP_PORT || "25"),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER ? {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      } : undefined,
    })

    await transporter.sendMail({
      from: process.env.SMTP_FROM || "CAP-BROS <noreply@capbros.com>",
      to: job.data.to,
      subject: job.data.subject,
      html: job.data.data.html as string || "",
    })

    logger.info(`[Email Worker] Email sent to ${job.data.to}`)
    return { success: true }
  },
  {
    connection,
    concurrency: 3,
  }
)

emailWorker.on("completed", (job) => {
  logger.info(`[Email Worker] Job ${job.id} completed`)
})

emailWorker.on("failed", (job, err) => {
  logger.error(`[Email Worker] Job ${job?.id} failed: ${err.message}`)
})

process.on("SIGTERM", async () => {
  logger.info("[Worker] SIGTERM received, closing gracefully...")
  await orderWorker.close()
  await emailWorker.close()
  await prisma.$disconnect()
  process.exit(0)
})

process.on("SIGINT", async () => {
  logger.info("[Worker] SIGINT received, closing gracefully...")
  await orderWorker.close()
  await emailWorker.close()
  await prisma.$disconnect()
  process.exit(0)
})

logger.info("CAP-BROS Worker is running. Press Ctrl+C to stop.")
