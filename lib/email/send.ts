import { log, instrument } from "@/lib/logger"
import { getResendClient, getEmailFrom } from "./client"
import type { SendEmailOptions, EmailResult } from "./types"

export async function sendEmail(options: SendEmailOptions): Promise<boolean> {
  const timer = instrument("email.send").start()
  const result = await sendRaw(options)

  if (!result.success) {
    log.error("Failed to send email", {
      error: result.error,
      to: options.to,
      subject: options.subject,
    })
    return timer.success(false)
  }

  log.info("Email sent successfully", {
    messageId: result.messageId,
    to: options.to,
    subject: options.subject,
  })

  return timer.success(true)
}

export async function sendRaw(options: SendEmailOptions): Promise<EmailResult> {
  const resend = getResendClient()
  const toArray = Array.isArray(options.to) ? options.to : [options.to]

  try {
    const { data, error } = await resend.emails.send({
      from: getEmailFrom(),
      to: toArray,
      subject: options.subject,
      html: options.html,
      text: options.text,
    })

    if (error) {
      log.error("Resend API error", { error: error.message })
      return { success: false, error: error.message }
    }

    return { success: true, messageId: data?.id }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"
    log.error("Failed to send email via Resend", { error: message })
    return { success: false, error: message }
  }
}
