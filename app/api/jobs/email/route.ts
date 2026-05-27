import { type NextRequest, NextResponse } from "next/server"
import { verifyQStashSignature } from "@/lib/jobs/verify"
import { processEmailJob } from "@/lib/jobs/email"
import { log } from "@/lib/logger"
import type { EmailJobData } from "@/lib/queue"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get("upstash-signature")

  const valid = await verifyQStashSignature(signature, body)
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  }

  let data: EmailJobData
  try {
    data = JSON.parse(body) as EmailJobData
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  try {
    const result = await processEmailJob(data)
    return NextResponse.json(result)
  } catch (err) {
    log.error("Email job handler failed", {
      to: data.to,
      error: (err as Error).message,
    })
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
