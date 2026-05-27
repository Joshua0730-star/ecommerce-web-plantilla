import { type NextRequest, NextResponse } from "next/server"
import { verifyQStashSignature } from "@/lib/jobs/verify"
import { processOrderJob } from "@/lib/jobs/order"
import { log } from "@/lib/logger"
import type { OrderJobData } from "@/lib/queue"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get("upstash-signature")

  const valid = await verifyQStashSignature(signature, body)
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  }

  let data: OrderJobData
  try {
    data = JSON.parse(body) as OrderJobData
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  try {
    const result = await processOrderJob(data)
    return NextResponse.json(result)
  } catch (err) {
    log.error("Order job handler failed", {
      orderId: data.orderId,
      error: (err as Error).message,
    })
    // Devolver 500 para que QStash reintente
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
