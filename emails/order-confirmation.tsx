const BRAND_NAME = "CAP-BROS";
const BRAND_COLOR = "#e94560";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

interface OrderEmailData {
  orderNumber: string;
  customerName?: string;
  items: Array<{
    productName: string;
    quantity: number;
    price: number;
    imageUrl?: string;
  }>;
  totalAmount: number;
}

export function renderOrderConfirmation(data: OrderEmailData): {
  html: string;
  text: string;
} {
  const itemsHtml = data.items
    .map((item) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #eee;">
          ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.productName}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px; vertical-align: middle; margin-right: 10px;" />` : ""}
          ${item.productName}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">$${item.price.toLocaleString("es-CO")}</td>
      </tr>
    `)
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Confirmación de Pedido - ${data.orderNumber}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f5f5f5;">
  <div style="background: #1a1a2e; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
    <h1 style="margin: 0; color: ${BRAND_COLOR};">${BRAND_NAME}</h1>
    <p style="margin: 10px 0 0 0;">¡Gracias por tu compra!</p>
  </div>

  <div style="background: #ffffff; padding: 30px; border-radius: 0 0 8px 8px;">
    <h2 style="color: #333; margin-top: 0;">Pedido #${data.orderNumber}</h2>

    ${
      data.customerName
        ? `<p>Hola <strong>${data.customerName}</strong>,</p>`
        : `<p>Hola,</p>`
    }

    <p>Tu pedido ha sido recibido y está siendo procesado. Te notificaremos cuando sea enviado.</p>

    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <thead>
        <tr style="background: #f5f5f5;">
          <th style="padding: 12px; text-align: left;">Producto</th>
          <th style="padding: 12px; text-align: center;">Cantidad</th>
          <th style="padding: 12px; text-align: right;">Precio</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="2" style="padding: 12px; text-align: right; font-weight: bold;">Total:</td>
          <td style="padding: 12px; text-align: right; font-weight: bold; font-size: 1.2em;">$${data.totalAmount.toLocaleString("es-CO")}</td>
        </tr>
      </tfoot>
    </table>

    <div style="background: #e8f5e9; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0; color: #2e7d32;"><strong>✓ Pedido confirmado</strong></p>
      <p style="margin: 5px 0 0 0; color: #666; font-size: 0.9em;">Recibirás un email cuando tu pedido sea enviado.</p>
    </div>

    <p style="color: #666; font-size: 0.9em; text-align: center; margin-top: 30px;">
      ¿Preguntas? Contáctanos en soporte@capbros.com
    </p>
  </div>
</body>
</html>
  `.trim();

  const text = `
${BRAND_NAME} - Confirmación de Pedido #${data.orderNumber}

Hola${data.customerName ? ` ${data.customerName}` : ""},

Tu pedido ha sido recibido.

Items:
${data.items.map((i) => `- ${i.productName} x${i.quantity}: $${i.price.toLocaleString("es-CO")}`).join("\n")}

Total: $${data.totalAmount.toLocaleString("es-CO")}

Te notificaremos cuando sea enviado.
  `.trim();

  return { html, text };
}