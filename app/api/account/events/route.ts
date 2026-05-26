import type { NextRequest } from "next/server"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { subscribeUserEvents, type AccountEvent } from "@/lib/events/bus"

// SSE endpoint: el cliente abre una sola conexión persistente y el servidor
// empuja eventos cuando ocurren (webhooks Stripe, cambios de pedido, etc.).
// Esto reemplaza el polling cada N segundos: una conexión por sesión.
export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: NextRequest) {
  const user = await getCurrentUserFromCookies()
  if (!user) {
    return new Response("Unauthorized", { status: 401 })
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: AccountEvent | { type: "ping" }) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
        } catch {
          // Conexión cerrada; el cleanup en cancel() se encargará.
        }
      }

      // Mensaje inicial para confirmar conexión
      controller.enqueue(encoder.encode(`: connected\n\n`))

      const unsubscribe = subscribeUserEvents(user.id, send)

      // Heartbeat para mantener la conexión viva detrás de proxies
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: keepalive ${Date.now()}\n\n`))
        } catch {
          clearInterval(heartbeat)
        }
      }, 25000)

      const close = () => {
        clearInterval(heartbeat)
        unsubscribe()
        try {
          controller.close()
        } catch {
          /* ignore */
        }
      }

      req.signal.addEventListener("abort", close)
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}
