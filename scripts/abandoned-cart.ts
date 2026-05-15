import { PrismaClient } from "@prisma/client";
import pino from "pino";
import nodemailer from "nodemailer";

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  transport: process.env.NODE_ENV === "development"
    ? { target: "pino-pretty", options: { colorize: true } }
    : undefined,
});

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

const ABANDONED_CART_HOURS = parseInt(process.env.ABANDONED_CART_HOURS || "24");
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://capbros.com";

async function getAbandonedCarts() {
  const thresholdDate = new Date(Date.now() - ABANDONED_CART_HOURS * 60 * 60 * 1000);

  const carts = await prisma.cart.findMany({
    where: {
      status: "ACTIVE",
      updatedAt: { lt: thresholdDate },
      user: {
        emailVerifiedAt: { not: null },
        email: { not: null },
      },
    },
    include: {
      user: { select: { id: true, email: true, name: true } },
      items: {
        include: {
          product: {
            select: {
              name: true,
              price: true,
              images: { take: 1, orderBy: { sortOrder: "asc" } },
            },
          },
        },
      },
    },
  });

  return carts.filter((cart) => cart.items.length > 0);
}

async function sendAbandonedCartEmail(
  email: string,
  cart: {
    id: string;
    items: Array<{
      product: { name: string; price: unknown; images: Array<{ url: string | null }> };
      quantity: number;
    }>;
  },
  totalValue: number
) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "localhost",
    port: parseInt(process.env.SMTP_PORT || "25"),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    } : undefined,
  });

  const itemsHtml = cart.items
    .map((item) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee;">
          ${item.product.images[0]?.url ? `<img src="${item.product.images[0].url}" alt="${item.product.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px; vertical-align: middle; margin-right: 10px;" />` : ""}
          ${item.product.name}
        </td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">$${Number(item.product.price).toLocaleString("es-CO")}</td>
      </tr>
    `)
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
          <tbody>${itemsHtml}</tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="padding: 10px; text-align: right; font-weight: bold;">Total:</td>
              <td style="padding: 10px; text-align: right; font-weight: bold; font-size: 1.2em;">$${totalValue.toLocaleString("es-CO")}</td>
            </tr>
          </tfoot>
        </table>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${APP_URL}/cart" style="background: #e94560; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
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

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "CAP-BROS <noreply@capbros.com>",
    to: email,
    subject: "¿Olvidaste algo? Tu carrito en CAP-BROS te está esperando",
    html,
  });

  logger.info(`[Email] Abandoned cart email sent to ${email}`);
}

async function markCartAsAbandoned(cartId: string) {
  await prisma.cart.update({
    where: { id: cartId },
    data: { status: "ABANDONED" },
  });

  await prisma.auditLog.create({
    data: {
      action: "CART_ABANDONED",
      metadata: JSON.stringify({ cartId, markedAt: new Date().toISOString() }),
    },
  });

  logger.info(`[Cart] Cart ${cartId} marked as abandoned`);
}

async function cleanupExpiredTokens() {
  const result = await prisma.refreshToken.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  logger.info(`[Cleanup] Deleted ${result.count} expired refresh tokens`);
}

async function cleanupStalePendingOrders() {
  const threshold = new Date(Date.now() - 30 * 60 * 1000); // 30 minutes

  const staleOrders = await prisma.order.findMany({
    where: {
      status: "PENDING",
      createdAt: { lt: threshold },
    },
    select: { id: true },
  });

  if (staleOrders.length === 0) return;

  const staleIds = staleOrders.map((o) => o.id);

  await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { orderId: { in: staleIds }, status: "PENDING" },
      data: { status: "EXPIRED" },
    });

    await tx.order.updateMany({
      where: { id: { in: staleIds } },
      data: { status: "CANCELLED" },
    });

    for (const orderId of staleIds) {
      const items = await tx.orderItem.findMany({
        where: { orderId },
        include: { product: { include: { variants: { include: { inventory: true } } } } },
      });

      for (const item of items) {
        for (const variant of item.product.variants) {
          if (variant.inventory && variant.inventory.reserved >= item.quantity) {
            await tx.inventory.update({
              where: { variantId: variant.id },
              data: { reserved: { decrement: item.quantity } },
            });
          }
        }
      }
    }
  });

  logger.info(`[Cleanup] Cancelled ${staleIds.length} stale PENDING orders and released inventory`);
}

async function main() {
  const startTime = Date.now();
  logger.info(`[Cron] Starting abandoned cart check (threshold: ${ABANDONED_CART_HOURS}h)`);

  try {
    await cleanupExpiredTokens();
    await cleanupStalePendingOrders();
    const abandonedCarts = await getAbandonedCarts();
    logger.info(`[Cron] Found ${abandonedCarts.length} abandoned carts`);

    let emailsSent = 0;
    let errors = 0;

    for (const cart of abandonedCarts) {
      if (!cart.user?.email) {
        logger.warn(`[Cart] Cart ${cart.id} has no email, skipping`);
        continue;
      }

      try {
        const items = cart.items.map((item) => ({
          productName: item.product.name,
          price: Number(item.product.price),
          quantity: item.quantity,
        }));

        const totalValue = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

        await sendAbandonedCartEmail(cart.user.email, cart, totalValue);
        await markCartAsAbandoned(cart.id);
        emailsSent++;

        await new Promise((resolve) => setTimeout(resolve, 1000));
      } catch (error) {
        logger.error(`[Cron] Failed to process cart ${cart.id}: ${error}`);
        errors++;
      }
    }

    const duration = Date.now() - startTime;
    logger.info(`[Cron] Completed in ${duration}ms`, {
      processed: abandonedCarts.length,
      emailsSent,
      errors,
    });
  } catch (error) {
    logger.error(`[Cron] Failed: ${error}`);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  logger.error(error);
  process.exit(1);
});