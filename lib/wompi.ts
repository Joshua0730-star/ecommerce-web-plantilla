import { createHash, createHmac, timingSafeEqual } from "crypto"

const WOMPI_API_BASE = process.env.WOMPI_API_BASE ?? "https://production.wompi.co/v1"
// Sandbox: https://sandbox.wompi.co/v1

export type WompiPaymentMethodType =
  | "CARD"
  | "NEQUI"
  | "PSE"
  | "BANCOLOMBIA_TRANSFER"
  | "BANCOLOMBIA_COLLECT"

export interface WompiTransaction {
  id: string
  reference: string
  status: "PENDING" | "APPROVED" | "DECLINED" | "ERROR" | "VOIDED"
  amount_in_cents: number
  currency: "COP"
  payment_method_type: WompiPaymentMethodType
  payment_method?: Record<string, unknown>
  redirect_url?: string | null
  created_at: string
  finalized_at?: string | null
  customer_email?: string
  status_message?: string | null
}

function getEnv(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`Missing env ${name}`)
  return v
}

/**
 * Firma de integridad para el Widget/Web Checkout.
 * Wompi exige: SHA-256(reference + amountInCents + currency + integritySecret)
 * (con expiration_time concatenado al final, opcional).
 */
export function buildIntegritySignature(params: {
  reference: string
  amountInCents: number
  currency?: "COP"
  expirationTime?: string
}): string {
  const integritySecret = getEnv("WOMPI_INTEGRITY_SECRET")
  const currency = params.currency ?? "COP"
  const base = params.expirationTime
    ? `${params.reference}${params.amountInCents}${currency}${params.expirationTime}${integritySecret}`
    : `${params.reference}${params.amountInCents}${currency}${integritySecret}`
  return createHash("sha256").update(base).digest("hex")
}

/**
 * Verifica la firma de los webhooks de eventos de Wompi.
 * Wompi envía: { event, data:{transaction}, signature:{checksum, properties}, timestamp, environment }
 * checksum = SHA-256(concat(values_de_properties) + timestamp + eventsSecret)
 */
export function verifyEventSignature(payload: any): boolean {
  const eventsSecret = getEnv("WOMPI_EVENTS_SECRET")
  const signature = payload?.signature
  const timestamp = payload?.timestamp
  if (!signature?.checksum || !signature?.properties || !Array.isArray(signature.properties) || !timestamp) {
    return false
  }

  const concatenated = signature.properties
    .map((path: string) => {
      // path tipo "transaction.id" — descenso en payload.data
      const value = path.split(".").reduce<any>((acc, key) => (acc ? acc[key] : undefined), payload.data)
      return value === undefined || value === null ? "" : String(value)
    })
    .join("")

  const expected = createHash("sha256")
    .update(`${concatenated}${timestamp}${eventsSecret}`)
    .digest("hex")

  try {
    const a = Buffer.from(expected, "hex")
    const b = Buffer.from(String(signature.checksum).toLowerCase(), "hex")
    if (a.length !== b.length) return false
    return timingSafeEqual(a, b)
  } catch {
    return false
  }
}

async function wompiFetch<T = any>(path: string, init?: RequestInit & { auth?: "public" | "private" }): Promise<T> {
  const auth = init?.auth ?? "private"
  const key = auth === "public" ? getEnv("WOMPI_PUBLIC_KEY") : getEnv("WOMPI_PRIVATE_KEY")
  const res = await fetch(`${WOMPI_API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      ...(init?.headers ?? {}),
    },
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = json?.error?.reason || json?.error?.messages || json?.error?.type || `Wompi ${res.status}`
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg))
  }
  return json.data ?? json
}

export async function getTransaction(transactionId: string): Promise<WompiTransaction> {
  return wompiFetch<WompiTransaction>(`/transactions/${transactionId}`, { auth: "private" })
}

export async function getTransactionByReference(reference: string): Promise<WompiTransaction | null> {
  const data = await wompiFetch<WompiTransaction[]>(`/transactions?reference=${encodeURIComponent(reference)}`, {
    auth: "private",
  })
  return Array.isArray(data) && data.length > 0 ? data[0] : null
}

/**
 * Construye la URL del Web Checkout (redirect, sin SDK).
 * Wompi acepta GET https://checkout.wompi.co/p/?public-key=...&currency=COP&amount-in-cents=...&reference=...&signature:integrity=...&redirect-url=...&customer-data:email=...
 */
export function buildCheckoutUrl(params: {
  reference: string
  amountInCents: number
  redirectUrl: string
  customerEmail?: string
  customerFullName?: string
  customerPhoneNumber?: string
  expirationTime?: string
}): string {
  const publicKey = getEnv("WOMPI_PUBLIC_KEY")
  const integrity = buildIntegritySignature({
    reference: params.reference,
    amountInCents: params.amountInCents,
    expirationTime: params.expirationTime,
  })

  const qs = new URLSearchParams()
  qs.set("public-key", publicKey)
  qs.set("currency", "COP")
  qs.set("amount-in-cents", String(params.amountInCents))
  qs.set("reference", params.reference)
  qs.set("signature:integrity", integrity)
  qs.set("redirect-url", params.redirectUrl)
  if (params.expirationTime) qs.set("expiration-time", params.expirationTime)
  if (params.customerEmail) qs.set("customer-data:email", params.customerEmail)
  if (params.customerFullName) qs.set("customer-data:full-name", params.customerFullName)
  if (params.customerPhoneNumber) qs.set("customer-data:phone-number", params.customerPhoneNumber)

  return `https://checkout.wompi.co/p/?${qs.toString()}`
}

export function mapWompiStatusToPayment(status: WompiTransaction["status"]):
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "REFUNDED" {
  switch (status) {
    case "APPROVED":
      return "SUCCEEDED"
    case "DECLINED":
    case "ERROR":
    case "VOIDED":
      return "FAILED"
    case "PENDING":
    default:
      return "PENDING"
  }
}
