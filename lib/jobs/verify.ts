import { Receiver } from "@upstash/qstash"
import { log } from "@/lib/logger"

let _receiver: Receiver | null = null

function getReceiver(): Receiver | null {
  if (_receiver) return _receiver
  const currentSigningKey = process.env.QSTASH_CURRENT_SIGNING_KEY
  const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY
  if (!currentSigningKey || !nextSigningKey) return null
  _receiver = new Receiver({ currentSigningKey, nextSigningKey })
  return _receiver
}

/**
 * Verifica la firma de un request entrante de QStash.
 * - En producción: requiere ambas claves QSTASH_CURRENT_SIGNING_KEY y QSTASH_NEXT_SIGNING_KEY.
 * - En desarrollo: si las claves no existen, permite el paso (útil para invocar handlers a mano).
 */
export async function verifyQStashSignature(
  signature: string | null,
  body: string
): Promise<boolean> {
  const receiver = getReceiver()
  if (!receiver) {
    if (process.env.NODE_ENV === "production") {
      log.error("QStash signing keys not configured in production")
      return false
    }
    log.warn("QStash signing keys not configured; allowing job in non-production")
    return true
  }
  if (!signature) return false
  try {
    return await receiver.verify({ signature, body })
  } catch (err) {
    log.error("QStash signature verification failed", { error: (err as Error).message })
    return false
  }
}
