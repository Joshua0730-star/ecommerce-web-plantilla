import { prisma } from "@/lib/prisma"
import { instrument, log } from "@/lib/logger"
import { redis } from "@/lib/redis"

export interface AbandonedCartInfo {
  cartId: string
  userId: string | null
  email: string | null
  items: Array<{
    productName: string
    quantity: number
    price: number
    imageUrl: string | null
  }>
  totalValue: number
  lastActivity: Date
  hoursSinceActivity: number
}

export const abandonedCartService = {
  async getAbandonedCarts(hoursThreshold: number = 24): Promise<AbandonedCartInfo[]> {
    const inst = instrument("abandonedCartService.getAbandonedCarts", { hoursThreshold })

    try {
      const thresholdDate = new Date(Date.now() - hoursThreshold * 60 * 60 * 1000)

      const carts = await prisma.cart.findMany({
        where: {
          status: "ACTIVE",
          updatedAt: { lt: thresholdDate },
          user: { emailVerifiedAt: { not: null } },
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
      })

      const abandonedCarts: AbandonedCartInfo[] = carts
        .filter((cart) => cart.items.length > 0)
        .map((cart) => {
          const items = cart.items.map((item) => ({
            productName: item.product.name,
            quantity: item.quantity,
            price: Number(item.product.price),
            imageUrl: item.product.images[0]?.url || null,
          }))

          const totalValue = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
          const hoursSinceActivity = Math.floor(
            (Date.now() - cart.updatedAt.getTime()) / (1000 * 60 * 60)
          )

          return {
            cartId: cart.id,
            userId: cart.user.id,
            email: cart.user.email,
            items,
            totalValue,
            lastActivity: cart.updatedAt,
            hoursSinceActivity,
          }
        })

      return inst.success(abandonedCarts)
    } catch (error) {
      return inst.error(error as Error)
    }
  },

  async markCartAsAbandoned(cartId: string): Promise<boolean> {
    const inst = instrument("abandonedCartService.markCartAsAbandoned", { cartId })

    try {
      await prisma.cart.update({
        where: { id: cartId },
        data: { status: "ABANDONED" },
      })

      log.info(`Cart ${cartId} marked as abandoned`)
      return inst.success(true)
    } catch (error) {
      return inst.error(error as Error)
    }
  },

  async sendAbandonedCartEmail(cart: AbandonedCartInfo): Promise<boolean> {
    const inst = instrument("abandonedCartService.sendAbandonedCartEmail", {
      cartId: cart.cartId,
      email: cart.email,
    })

    try {
      if (!cart.email) {
        return inst.success(false)
      }

      log.info("Abandoned cart email would be sent", {
        to: cart.email,
        cartId: cart.cartId,
        totalValue: cart.totalValue,
        itemCount: cart.items.length,
      })

      return inst.success(true)
    } catch (error) {
      return inst.error(error as Error)
    }
  },

  async processAbandonedCarts(hoursThreshold: number = 24): Promise<{
    processed: number
    emailsSent: number
    errors: number
  }> {
    const inst = instrument("abandonedCartService.processAbandonedCarts", { hoursThreshold })

    try {
      const abandonedCarts = await this.getAbandonedCarts(hoursThreshold)

      let emailsSent = 0
      let errors = 0

      for (const cart of abandonedCarts) {
        try {
          await this.sendAbandonedCartEmail(cart)
          await this.markCartAsAbandoned(cart.cartId)
          emailsSent++
        } catch (error) {
          log.error(`Failed to process abandoned cart ${cart.cartId}`, {
            error: (error as Error).message,
          })
          errors++
        }
      }

      const result = {
        processed: abandonedCarts.length,
        emailsSent,
        errors,
      }

      log.info("Abandoned carts processed", result)
      return inst.success(result)
    } catch (error) {
      return inst.error(error as Error)
    }
  },

  async getCartStats(): Promise<{
    active: number
    abandoned: number
    converted: number
    total: number
    avgValue: number
    recoveryRate: number
  }> {
    const inst = instrument("abandonedCartService.getCartStats")

    try {
      const [active, abandoned, converted, total] = await Promise.all([
        prisma.cart.count({ where: { status: "ACTIVE" } }),
        prisma.cart.count({ where: { status: "ABANDONED" } }),
        prisma.cart.count({ where: { status: "CONVERTED" } }),
        prisma.cart.count({ where: { status: { not: "ABANDONED" } } }),
      ])

      const recoveryRate = total > 0 ? (converted / total) * 100 : 0

      return inst.success({
        active,
        abandoned,
        converted,
        total: active + abandoned + converted,
        avgValue: 0,
        recoveryRate,
      })
    } catch (error) {
      return inst.error(error as Error)
    }
  },
}

export async function runAbandonedCartCheck() {
  const ABANDONED_CART_HOURS = 24
  const result = await abandonedCartService.processAbandonedCarts(ABANDONED_CART_HOURS)
  log.info("Scheduled abandoned cart check completed", result)
  return result
}