import { type NextRequest, NextResponse } from "next/server"
import { verifyQStashSignature } from "@/lib/jobs/verify"
import { processAnalyticsJob } from "@/lib/jobs/analytics"
import { log } from "@/lib/logger"
import type { AnalyticsJobData } from "@/lib/queue"

export const runtime = "nodejs"
export const maxDuration = 30

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get("upstash-signature")

  const valid = await verifyQStashSignature(signature, body)
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  }

  let data: AnalyticsJobData
  try {
    data = JSON.parse(body) as AnalyticsJobData
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  try {
    const result = await processAnalyticsJob(data)
    return NextResponse.json(result)
  } catch (err) {
    log.error("Analytics job handler failed", {
      event: data.event,
      error: (err as Error).message,
    })
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
