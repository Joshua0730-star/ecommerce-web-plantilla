import { baseLayout, formatCOP, BRAND } from "./base"

const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string; message: string }> = {
  SHIPPED: {
    label: "Enviado",
    color: "#1565c0",
    bgColor: "#e3f2fd",
    message: "Tu pedido ha sido enviado y está en camino. Pronto lo recibirás.",
  },
  DELIVERED: {
    label: "Entregado",
    color: "#2e7d32",
    bgColor: "#e8f5e9",
    message: "¡Tu pedido ha sido entregado! Esperamos que disfrutes tu compra.",
  },
  CANCELLED: {
    label: "Cancelado",
    color: "#c62828",
    bgColor: "#ffebee",
    message: "Tu pedido ha sido cancelado. Si tienes preguntas, contáctanos.",
  },
}

interface OrderStatusEmailData {
  orderId: string
  orderNumber: string
  customerName?: string
  customerEmail: string
  status: string
  total: number
  items: { productName: string; quantity: number }[]
}

export function buildOrderStatusEmail(data: OrderStatusEmailData): { html: string; text: string; subject: string } {
  const config = STATUS_CONFIG[data.status] || {
    label: data.status,
    color: BRAND.text,
    bgColor: BRAND.lightBg,
    message: `El estado de tu pedido ha cambiado a: ${data.status}`,
  }

  const orderNum = data.orderNumber

  const itemsList = data.items
    .map((item) => `<li style="padding:4px 0;">${item.productName} × ${item.quantity}</li>`)
    .join("")

  const html = baseLayout({
    heading: `Pedido #${orderNum}`,
    subheading: `Estado: ${config.label}`,
    children: `
      ${data.customerName ? `<p style="color:${BRAND.text};">Hola <strong>${data.customerName}</strong>,</p>` : `<p style="color:${BRAND.text};">Hola,</p>`}

      <p style="color:${BRAND.text};">${config.message}</p>

      <div style="background:${config.bgColor};padding:15px;border-radius:8px;margin:20px 0;text-align:center;">
        <p style="margin:0;color:${config.color};font-weight:bold;font-size:18px;">${config.label}</p>
      </div>

      <div style="background:#ffffff;border:1px solid #eee;border-radius:8px;padding:15px;margin:20px 0;">
        <p style="margin:0 0 10px 0;font-weight:bold;font-size:13px;color:${BRAND.muted};text-transform:uppercase;letter-spacing:1px;">Resumen del pedido</p>
        <ul style="margin:0;padding-left:20px;color:${BRAND.text};font-size:14px;">
          ${itemsList}
        </ul>
        <p style="margin:10px 0 0 0;font-weight:bold;color:${BRAND.text};">Total: ${formatCOP(data.total)}</p>
      </div>

      ${data.status === "DELIVERED" ? `
      <div style="text-align:center;margin:20px 0;">
        <p style="color:${BRAND.muted};font-size:13px;">¿Tienes alguna pregunta sobre tu pedido?</p>
        <p style="color:${BRAND.text};font-size:14px;">Contáctanos en <a href="mailto:soporte@shopyjay.com" style="color:${BRAND.accent};">soporte@shopyjay.com</a></p>
      </div>` : ""}
    `,
  })

  const text = [
    `ShopyJay - Pedido #${orderNum} — ${config.label}`,
    "",
    data.customerName ? `Hola ${data.customerName},` : "Hola,",
    "",
    config.message,
    "",
    "Resumen:",
    ...data.items.map((i) => `  • ${i.productName} × ${i.quantity}`),
    `Total: ${formatCOP(data.total)}`,
  ].join("\n")

  return {
    html,
    text,
    subject: `Pedido #${orderNum} — ${config.label} | ShopyJay`,
  }
}
