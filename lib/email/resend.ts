import { Resend } from "resend"

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM || "onboarding@resend.dev"
}

export function getResendClient(): Resend {
  return new Resend(process.env.RESEND_API_KEY || "")
}

export async function sendEmailViaResend({
  to,
  subject,
  html,
  text,
}: {
  to: string | string[]
  subject: string
  html?: string
  text?: string
}) {
  const resend = getResendClient()
  const { data, error } = await resend.emails.send({
    from: getEmailFrom(),
    to,
    subject,
    html,
    text,
  } as any)

  if (error) {
    return { success: false, error: error.message }
  }

  return { success: true, messageId: data?.id }
}
