import { Resend } from "resend"

const resend = new Resend(process.env.RESEND_API_KEY)

export function getResendClient(): Resend {
  return resend
}

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM || "onboarding@resend.dev"
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "https://shopyjay.com"
}
