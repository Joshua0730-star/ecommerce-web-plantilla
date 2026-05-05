import { Queue, Worker, Job } from "bullmq";
import Redis from "ioredis";
import { instrument, log } from "@/lib/logger";

// For BullMQ, we need a raw Redis connection (not Upstash REST API)
// Use UPSTASH_REDIS_REST_URL for REST operations (rate limiting, caching)
// Use REDIS_URL for BullMQ (ioredis with raw protocol)
const REDIS_URL = process.env.REDIS_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const REDIS_TOKEN = process.env.REDIS_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

// Create ioredis connection for BullMQ
const connection = {
  host: process.env.REDIS_HOST || "localhost",
  port: parseInt(process.env.REDIS_PORT || "6379"),
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  password: process.env.REDIS_PASSWORD || undefined,
};

// If using Upstash, we need a different approach since BullMQ uses Redis protocol
// For development, you can use a local Redis or Upstash with raw connection
let queueConnection = connection;

// Override for Upstash if available (they support Redis protocol)
if (REDIS_URL.includes("upstash.io") && REDIS_TOKEN) {
  // Upstash provides Redis protocol access via custom endpoint
  // This requires setting UPSTASH_REDIS_URL env var manually in Vercel
  log.warn("Using default connection. Set REDIS_URL for BullMQ if using local Redis");
}

export const orderQueue = new Queue("orders", { connection });
export const emailQueue = new Queue("emails", { connection });
export const analyticsQueue = new Queue("analytics", { connection });

export interface OrderJobData {
  orderId: string;
  userId: string;
  email: string;
  orderNumber: string;
  totalAmount: number;
  items: Array<{
    productName: string;
    quantity: number;
    price: number;
  }>;
}

export interface EmailJobData {
  to: string;
  subject: string;
  template: string;
  data: Record<string, unknown>;
}

export interface AnalyticsJobData {
  event: string;
  properties: Record<string, unknown>;
  userId?: string;
}

export async function enqueueOrderProcessing(data: OrderJobData) {
  const inst = instrument("queue.enqueueOrderProcessing");
  try {
    const job = await orderQueue.add("process-order", data, {
      priority: 10,
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnComplete: { age: 3600 },
      removeOnFail: { age: 86400 },
    });
    log.info(`Order job enqueued: ${job.id}`, { orderId: data.orderId });
    return inst.success(job.id);
  } catch (error) {
    return inst.error(error as Error);
  }
}

export async function enqueueEmail(data: EmailJobData) {
  const inst = instrument("queue.enqueueEmail");
  try {
    const job = await emailQueue.add("send-email", data, {
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: { age: 3600 },
    });
    return inst.success(job.id);
  } catch (error) {
    return inst.error(error as Error);
  }
}

export async function enqueueAnalytics(data: AnalyticsJobData) {
  const inst = instrument("queue.enqueueAnalytics");
  try {
    await analyticsQueue.add("track-event", data, {
      attempts: 2,
      removeOnComplete: true,
    });
    return inst.success(true);
  } catch (error) {
    return inst.error(error as Error);
  }
}

export function createOrderWorker() {
  return new Worker<OrderJobData>(
    "orders",
    async (job) => {
      const inst = instrument("worker.orderProcessor", { orderId: job.data.orderId });
      try {
        log.info(`Processing order ${job.data.orderId}`, { jobId: job.id });

        await Promise.allSettled([
          processOrderConfirmation(job.data),
          processInventoryAudit(job.data),
          processAnalytics(job.data),
        ]);

        return inst.success({ success: true, orderId: job.data.orderId });
      } catch (error) {
        return inst.error(error as Error);
      }
    },
    { connection, concurrency: 5 }
  );
}

export function createEmailWorker() {
  return new Worker<EmailJobData>(
    "emails",
    async (job) => {
      const inst = instrument("worker.emailProcessor", { to: job.data.to });
      try {
        await sendEmail(job.data);
        return inst.success({ success: true });
      } catch (error) {
        return inst.error(error as Error);
      }
    },
    { connection, concurrency: 3 }
  );
}

async function processOrderConfirmation(data: OrderJobData) {
  log.info("Sending order confirmation email", { orderId: data.orderId, email: data.email });
}

async function processInventoryAudit(data: OrderJobData) {
  log.info("Syncing inventory audit", { orderId: data.orderId });
}

async function processAnalytics(data: OrderJobData) {
  log.info("Tracking analytics event", { orderId: data.orderId });
}

async function sendEmail(data: EmailJobData) {
  log.info("Sending email", { to: data.to, template: data.template });
}

export const worker = createOrderWorker();
export const emailWorker = createEmailWorker();

worker.on("completed", (job) => {
  log.info(`Job ${job.id} completed`, { orderId: job.data.orderId });
});

worker.on("failed", (job, err) => {
  log.error(`Job ${job?.id} failed`, { error: err.message, orderId: job?.data.orderId });
});

emailWorker.on("completed", (job) => {
  log.info(`Email job ${job.id} completed`, { to: job.data.to });
});

emailWorker.on("failed", (job, err) => {
  log.error(`Email job ${job?.id} failed`, { error: err.message });
});