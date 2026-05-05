import { Resend } from "resend";
import { log } from "@/lib/logger";

const resend = new Resend(process.env.RESEND_API_KEY);

export function getResendClient() {
  return resend;
}

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM || "onboarding@resend.dev";
}

export async function sendEmailViaResend({
  to,
  subject,
  html,
  text,
}: {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const toArray = Array.isArray(to) ? to : [to];

  try {
    const data = await resend.emails.send({
      from: getEmailFrom(),
      to: toArray,
      subject,
      html,
      text,
    });

    if (data.error) {
      log.error("Resend API error", { error: data.error });
      return { success: false, error: data.error.message };
    }

    log.info("Email sent via Resend", {
      messageId: data.data?.id,
      to: toArray,
      subject,
    });

    return { success: true, messageId: data.data?.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    log.error("Failed to send email via Resend", { error: message });
    return { success: false, error: message };
  }
}