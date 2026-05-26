"use client"

import { useEffect, useLayoutEffect, useRef } from "react"

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

export type ServerAccountEvent =
  | {
    type: "order.updated"
    orderId: string
    status: string
    paymentStatus?: string
    paidAt?: string | null
    cancelledAt?: string | null
    error?: string | null
  }
  | { type: "order.created"; orderId: string }
  | { type: "profile.updated"; name?: string }
  | { type: "ping" }

/**
 * Suscribe el cliente a eventos del servidor mediante SSE.
 * Una sola conexión persistente reemplaza el polling: el servidor empuja
 * las actualizaciones cuando ocurren (webhooks Stripe, cancelaciones, etc).
 */
export function useAccountEvents(handler: (event: ServerAccountEvent) => void, enabled = true) {
  const handlerRef = useRef(handler)
  useIsoLayoutEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return

    let es: EventSource | null = null
    let retry = 0
    let timer: ReturnType<typeof setTimeout> | null = null
    let cancelled = false

    const connect = () => {
      if (cancelled) return
      es = new EventSource("/api/account/events")

      es.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data) as ServerAccountEvent
          handlerRef.current(data)
        } catch {
          /* ignore malformed messages */
        }
      }

      es.onopen = () => {
        retry = 0
      }

      es.onerror = () => {
        es?.close()
        es = null
        if (cancelled) return
        retry = Math.min(retry + 1, 6)
        // backoff exponencial: 1s, 2s, 4s, 8s, 16s, 32s
        const delay = Math.min(1000 * 2 ** retry, 32000)
        timer = setTimeout(connect, delay)
      }
    }

    connect()

    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      es?.close()
    }
  }, [enabled])
}
