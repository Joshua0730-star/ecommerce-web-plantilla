import { sendEmailViaResend, getEmailFrom, getResendClient } from "./resend";
import { log, instrument } from "@/lib/logger";

export { getEmailFrom, getResendClient };

interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: SendEmailOptions): Promise<boolean> {
  const inst = instrument("email.send");
  try {
    const result = await sendEmailViaResend({
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    if (!result.success) {
      log.error("Failed to send email", {
        error: result.error,
        to: options.to,
        subject: options.subject,
      });
      return inst.success(false);
    }

    log.info("Email sent successfully", {
      messageId: result.messageId,
      to: options.to,
      subject: options.subject,
    });

    return inst.success(true);
  } catch (error) {
    log.error("Failed to send email", {
      error: (error as Error).message,
      to: options.to,
      subject: options.subject,
    });
    return inst.error(error as Error);
  }
}

export async function sendOrderConfirmation(
  email: string,
  orderData: {
    orderId: string;
    orderNumber: string;
    totalAmount: number;
    items: Array<{
      productName: string;
      quantity: number;
      price: number;
    }>;
    customerName?: string;
  }
): Promise<boolean> {
  const inst = instrument("email.sendOrderConfirmation", { orderId: orderData.orderId });

  try {
    const itemsHtml = orderData.items
      .map(
        (item) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.productName}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">$${item.price.toLocaleString("es-CO")}</td>
      </tr>
    `
      )
      .join("");

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Confirmación de Pedido - ${orderData.orderNumber}</title>
    </head>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #1a1a2e; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; color: #e94560;">CAP-BROS</h1>
        <p style="margin: 10px 0 0 0;">¡Gracias por tu compra!</p>
      </div>

      <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px;">
        <h2 style="color: #333; margin-top: 0;">Pedido #${orderData.orderNumber}</h2>

        ${
          orderData.customerName
            ? `<p>Hola <strong>${orderData.customerName}</strong>,</p>`
            : `<p>Hola,</p>`
        }

        <p>Tu pedido ha sido recibido y está siendo procesado. Te notificaremos cuando sea enviado.</p>

        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr style="background: #eee;">
              <th style="padding: 10px; text-align: left;">Producto</th>
              <th style="padding: 10px; text-align: center;">Cantidad</th>
              <th style="padding: 10px; text-align: right;">Precio</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="padding: 10px; text-align: right; font-weight: bold;">Total:</td>
              <td style="padding: 10px; text-align: right; font-weight: bold; font-size: 1.2em;">$${orderData.totalAmount.toLocaleString("es-CO")}</td>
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
    `;

    return sendEmail({
      to: email,
      subject: `Pedido #${orderData.orderNumber} - Confirmación CAP-BROS`,
      html,
      text: `
CAP-BROS - Confirmación de Pedido #${orderData.orderNumber}

Hola${orderData.customerName ? ` ${orderData.customerName}` : ""},

Tu pedido ha sido recibido.

Items:
${orderData.items.map((i) => `- ${i.productName} x${i.quantity}: $${i.price}`).join("\n")}

Total: $${orderData.totalAmount.toLocaleString("es-CO")}

Te notificaremos cuando sea enviado.
      `,
    });
  } catch (error) {
    return inst.error(error as Error);
  }
}

export async function sendAbandonedCartEmail(
  email: string,
  cartData: {
    cartId: string;
    items: Array<{
      productName: string;
      quantity: number;
      price: number;
      imageUrl?: string;
    }>;
    totalValue: number;
  }
): Promise<boolean> {
  const inst = instrument("email.sendAbandonedCart", { cartId: cartData.cartId });

  try {
    const itemsHtml = cartData.items
      .map(
        (item) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee;">
          ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.productName}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px; vertical-align: middle; margin-right: 10px;" />` : ""}
          ${item.productName}
        </td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">$${item.price.toLocaleString("es-CO")}</td>
      </tr>
    `
      )
      .join("");

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>¿Olvidaste algo? - CAP-BROS</title>
    </head>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #1a1a2e; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; color: #e94560;">CAP-BROS</h1>
        <p style="margin: 10px 0 0 0;">¿Olvidaste algo?</p>
      </div>

      <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px;">
        <h2 style="color: #333; margin-top: 0;">Tu carrito te está esperando</h2>

        <p>Notamos que dejaste algunos items en tu carrito. ¿No era lo que buscabas o solo necesitas un poco más de tiempo?</p>

        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr style="background: #eee;">
              <th style="padding: 10px; text-align: left;">Producto</th>
              <th style="padding: 10px; text-align: center;">Cantidad</th>
              <th style="padding: 10px; text-align: right;">Precio</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="padding: 10px; text-align: right; font-weight: bold;">Total:</td>
              <td style="padding: 10px; text-align: right; font-weight: bold; font-size: 1.2em;">$${cartData.totalValue.toLocaleString("es-CO")}</td>
            </tr>
          </tfoot>
        </table>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || "https://capbros.com"}/cart" style="background: #e94560; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Completar mi pedido
          </a>
        </div>

        <p style="color: #666; font-size: 0.9em; text-align: center;">
          Si no deseas continuar, puedes ignorar este email. Tu carrito se mantendrá disponible por 7 días.
        </p>
      </div>
    </body>
    </html>
    `;

    return sendEmail({
      to: email,
      subject: "¿Olvidaste algo? Tu carrito en CAP-BROS te está esperando",
      html,
    });
  } catch (error) {
    return inst.error(error as Error);
  }
}

export async function verifyResendConnection(): Promise<boolean> {
  const inst = instrument("email.verifyConnection");
  try {
    const resend = getResendClient();
    const { data, error } = await resend.domains.list();

    if (error) {
      log.error("Resend connection failed", { error: error.message });
      return inst.success(false);
    }

    log.info("Resend connection verified", { domainCount: data?.length || 0 });
    return inst.success(true);
  } catch (error) {
    log.error("Resend connection failed", { error: (error as Error).message });
    return inst.error(error as Error);
  }
}