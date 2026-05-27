import { log } from "@/lib/logger"
import type { AnalyticsJobData } from "@/lib/queue"

export async function processAnalyticsJob(data: AnalyticsJobData) {
  // Placeholder: aquí enviarías el evento a tu proveedor de analytics
  // (PostHog, Mixpanel, Segment, etc.). Por ahora solo lo registramos.
  log.info("Analytics event tracked", {
    event: data.event,
    userId: data.userId,
    properties: data.properties,
  })
  return { success: true }
}
