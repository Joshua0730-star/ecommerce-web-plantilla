#!/usr/bin/env tsx
import { PrismaClient } from "@prisma/client"
import Stripe from "stripe"
import Redis from "ioredis"

const prisma = new PrismaClient()
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-04-30.basil",
})

console.log("\n🔍 Testing CAP-BROS Payment Infrastructure\n")
console.log("=".repeat(50))

async function checkStripe() {
  console.log("\n1️⃣  Stripe Connection")
  try {
    const account = await stripe.accounts.retrieve()
    console.log(`   ✅ Connected - Account: ${account.id}`)
    console.log(`   Mode: ${account.details_submitted ? "Active" : "Restricted"}`)
  } catch (error) {
    console.log(`   ❌ FAILED: ${(error as Error).message}`)
  }
}

async function checkDatabase() {
  console.log("\n2️⃣  Database Connection")
  try {
    const [orders, products, payments] = await Promise.all([
      prisma.order.count(),
      prisma.product.count(),
      prisma.payment.count(),
    ])
    console.log(`   ✅ Connected`)
    console.log(`   Orders: ${orders}, Products: ${products}, Payments: ${payments}`)
  } catch (error) {
    console.log(`   ❌ FAILED: ${(error as Error).message}`)
  }
}

async function checkRedisTCP() {
  console.log("\n3️⃣  BullMQ Redis (TCP)")
  const tcpUrl = process.env.UPSTASH_REDIS_TCP_URL
  const tcpToken = process.env.UPSTASH_REDIS_TCP_TOKEN

  if (!tcpUrl) {
    console.log(`   ⚠️  Not configured: UPSTASH_REDIS_TCP_URL not set`)
    console.log(`   Fix: Get TCP URL from Upstash Console > Database > Connect`)
    return
  }

  try {
    const redis = new Redis(tcpUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    })
    await redis.ping()
    console.log(`   ✅ Connected to Upstash TCP`)
    await redis.quit()
  } catch (error) {
    console.log(`   ❌ FAILED: ${(error as Error).message}`)
  }
}

async function checkRedisREST() {
  console.log("\n4️⃣  Rate Limiting Redis (REST)")
  const restUrl = process.env.UPSTASH_REDIS_REST_URL

  if (!restUrl) {
    console.log(`   ⚠️  Not configured: UPSTASH_REDIS_REST_URL not set`)
    return
  }

  try {
    const res = await fetch(`${restUrl}/incr/test`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
    })
    if (res.ok) {
      console.log(`   ✅ Connected to Upstash REST`)
    } else {
      console.log(`   ❌ REST API error: ${res.status}`)
    }
  } catch (error) {
    console.log(`   ❌ FAILED: ${(error as Error).message}`)
  }
}

function checkWebhookSecret() {
  console.log("\n5️⃣  Webhook Configuration")
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (secret?.startsWith("whsec_")) {
    console.log(`   ✅ Secret configured`)
  } else if (secret) {
    console.log(`   ⚠️  Secret looks invalid: ${secret.substring(0, 10)}...`)
  } else {
    console.log(`   ❌ Not configured: STRIPE_WEBHOOK_SECRET not set`)
    console.log(`   Fix: Run 'stripe listen --forward-to localhost:3000/api/webhooks/stripe'`)
  }
}

function checkEnv() {
  console.log("\n6️⃣  Environment Variables")
  const vars = [
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "UPSTASH_REDIS_TCP_URL",
    "UPSTASH_REDIS_TCP_TOKEN",
    "RESEND_API_KEY",
    "DATABASE_URL",
  ]

  for (const v of vars) {
    const val = process.env[v]
    if (val) {
      const display = v.includes("KEY") || v.includes("TOKEN")
        ? `${val.substring(0, 10)}...`
        : val
      console.log(`   ✅ ${v}: ${display}`)
    } else {
      console.log(`   ❌ ${v}: not set`)
    }
  }
}

async function main() {
  await checkStripe()
  await checkDatabase()
  await checkRedisTCP()
  await checkRedisREST()
  checkWebhookSecret()
  checkEnv()

  console.log("\n" + "=".repeat(50))
  console.log("\n📋 Test Cards (Stripe Test Mode)")
  console.log("   4242 4242 4242 4242  - Payment succeeds")
  console.log("   4000 0025 0000 3155  - 3D Secure (authentication)")
  console.log("   4000 0000 0000 9995  - Insufficient funds")
  console.log("   4000 0000 0000 0002  - Card declined")

  console.log("\n🚀 Quick Start Commands")
  console.log("   1. Run worker:    npm run worker:dev")
  console.log("   2. Stripe CLI:    stripe listen --forward-to localhost:3000/api/webhooks/stripe")
  console.log("   3. Copy the webhook secret output by stripe listen")
  console.log("   4. Paste into .env as STRIPE_WEBHOOK_SECRET")
  console.log("   5. Add items to cart and go to /checkout")
  console.log("\n")

  await prisma.$disconnect()
}

main().catch(console.error)
