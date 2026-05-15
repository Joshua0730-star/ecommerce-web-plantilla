import { baseLayout, formatCOP, BRAND } from "./base"
import type { OrderEmailData } from "../types"

function itemsTable(items: OrderEmailData["items"]): string {
  const rows = items
    .map(
      (item) => `
    <tr>
      <td style="padding:12px;border-bottom:1px solid #eee;">
        ${item.image ? `<img src="${item.image}" alt="" style="width:40px;height:40px;object-fit:cover;border-radius:4px;vertical-align:middle;margin-right:10px;" />` : ""}
        <span style="vertical-align:middle;">${item.productName}</span>
      </td>
      <td style="padding:12px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
      <td style="padding:12px;border-bottom:1px solid #eee;text-align:right;">${formatCOP(item.price)}</td>
    </tr>`
    )
    .join("")

  return `
  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:20px 0;">
    <thead>
      <tr style="background:#eee;">
        <th style="padding:10px;text-align:left;font-size:13px;color:${BRAND.muted};">Producto</th>
        <th style="padding:10px;text-align:center;font-size:13px;color:${BRAND.muted};">Cant.</th>
        <th style="padding:10px;text-align:right;font-size:13px;color:${BRAND.muted};">Precio</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`
}

function shippingInfo(data: OrderEmailData): string {
  if (!data.shippingAddress) return ""

  const addr = data.shippingAddress
  const lines = [addr.line1]
  if (addr.line2) lines.push(addr.line2)
  lines.push(`${addr.city}${addr.state ? `, ${addr.state}` : ""}${addr.postalCode ? ` ${addr.postalCode}` : ""}`)

  return `
  <div style="background:#ffffff;border:1px solid #eee;border-radius:8px;padding:15px;margin:20px 0;">
    <p style="margin:0 0 8px 0;font-weight:bold;font-size:13px;color:${BRAND.muted};text-transform:uppercase;letter-spacing:1px;">Dirección de envío</p>
    <p style="margin:0;color:${BRAND.text};font-size:14px;line-height:1.6;">${lines.join("<br>")}</p>
  </div>`
}

export function buildOrderConfirmationEmail(data: OrderEmailData): { html: string; text: string; subject: string } {
  const orderNum = data.orderNumber

  const html = baseLayout({
    heading: `Pedido #${orderNum}`,
    subheading: "¡Gracias por tu compra!",
    children: `
      ${data.customerName ? `<p style="color:${BRAND.text};">Hola <strong>${data.customerName}</strong>,</p>` : `<p style="color:${BRAND.text};">Hola,</p>`}

      <p style="color:${BRAND.text};">Tu pedido ha sido confirmado y está siendo preparado. Te avisaremos cuando sea enviado.</p>

      ${itemsTable(data.items)}

      <table width="100%" cellpadding="0" cellspacing="0" style="margin:10px 0;">
        <tr>
          <td style="padding:6px 0;text-align:right;color:${BRAND.muted};">Subtotal:</td>
          <td style="padding:6px 0;text-align:right;width:100px;">${formatCOP(data.subtotal)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;text-align:right;color:${BRAND.muted};">Envío:</td>
          <td style="padding:6px 0;text-align:right;">${data.shipping === 0 ? '<span style="color:#2e7d32;">Gratis</span>' : formatCOP(data.shipping)}</td>
        </tr>
        <tr>
          <td colspan="2" style="padding:10px 0;"><hr style="border:none;border-top:1px solid #ddd;"></td>
        </tr>
        <tr>
          <td style="padding:6px 0;text-align:right;font-weight:bold;font-size:16px;">Total:</td>
          <td style="padding:6px 0;text-align:right;font-weight:bold;font-size:16px;">${formatCOP(data.total)}</td>
        </tr>
      </table>

      ${shippingInfo(data)}

      <div style="background:${BRAND.successBg};padding:15px;border-radius:8px;margin:20px 0;text-align:center;">
        <p style="margin:0;color:${BRAND.success};font-weight:bold;">✓ Pedido confirmado</p>
        <p style="margin:5px 0 0 0;color:${BRAND.muted};font-size:13px;">Te estaremos avisando cuando tu pedido llegue.</p>
      </div>
    `,
  })

  const text = [
    `CAP-BROS - Confirmación de Pedido #${orderNum}`,
    "",
    data.customerName ? `Hola ${data.customerName},` : "Hola,",
    "",
    "Tu pedido ha sido confirmado y está siendo preparado.",
    "",
    "Items:",
    ...data.items.map((i) => `  • ${i.productName} x${i.quantity}: ${formatCOP(i.price)}`),
    "",
    `Subtotal: ${formatCOP(data.subtotal)}`,
    `Envío: ${data.shipping === 0 ? "Gratis" : formatCOP(data.shipping)}`,
    `Total: ${formatCOP(data.total)}`,
    "",
    "Te estaremos avisando cuando tu pedido llegue.",
  ].join("\n")

  return {
    html,
    text,
    subject: `Pedido #${orderNum} confirmado — CAP-BROS`,
  }
}
