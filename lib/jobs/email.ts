import { sendRaw } from "@/lib/email"
import { log } from "@/lib/logger"
import type { EmailJobData } from "@/lib/queue"

export async function processEmailJob(data: EmailJobData) {
  const html = (data.data?.html as string) || ""
  const text = (data.data?.text as string) || undefined

  if (!html && !text) {
    log.warn("Email job missing html/text body", { to: data.to, template: data.template })
  }

  const result = await sendRaw({
    to: data.to,
    subject: data.subject,
    html,
    text,
  })

  if (!result.success) {
    log.error("Email job failed", { to: data.to, error: result.error })
    throw new Error(result.error || "Email send failed")
  }

  return { success: true, messageId: result.messageId }
}
