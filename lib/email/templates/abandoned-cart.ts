import { baseLayout, formatCOP, BRAND } from "./base"
import { getAppUrl } from "../client"
import type { AbandonedCartEmailData } from "../types"

export function buildAbandonedCartEmail(data: AbandonedCartEmailData): { html: string; subject: string } {
  const rows = data.items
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

  const cartUrl = `${getAppUrl()}/cart`

  const html = baseLayout({
    heading: "¿Olvidaste algo?",
    subheading: "Tu carrito te está esperando",
    children: `
      ${data.customerName ? `<p style="color:${BRAND.text};">Hola <strong>${data.customerName}</strong>,</p>` : ""}

      <p style="color:${BRAND.text};">Notamos que dejaste algunos items en tu carrito. ¿No era lo que buscabas o solo necesitas un poco más de tiempo?</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:20px 0;">
        <thead>
          <tr style="background:#eee;">
            <th style="padding:10px;text-align:left;font-size:13px;color:${BRAND.muted};">Producto</th>
            <th style="padding:10px;text-align:center;font-size:13px;color:${BRAND.muted};">Cant.</th>
            <th style="padding:10px;text-align:right;font-size:13px;color:${BRAND.muted};">Precio</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding:12px;text-align:right;font-weight:bold;">Total:</td>
            <td style="padding:12px;text-align:right;font-weight:bold;font-size:16px;">${formatCOP(data.totalValue)}</td>
          </tr>
        </tfoot>
      </table>

      <div style="text-align:center;margin:30px 0;">
        <a href="${cartUrl}" style="background:${BRAND.accent};color:#ffffff;padding:15px 30px;text-decoration:none;border-radius:8px;font-weight:bold;display:inline-block;">
          Completar mi pedido
        </a>
      </div>

      <p style="color:${BRAND.muted};font-size:12px;text-align:center;">
        Si no deseas continuar, puedes ignorar este email. Tu carrito se mantendrá disponible por 7 días.
      </p>
    `,
  })

  return {
    html,
    subject: "¿Olvidaste algo? Tu carrito en CAP-BROS te está esperando",
  }
}
