import { prisma } from "@/lib/prisma";
import { instrument } from "@/lib/logger";

export interface ReservationItem {
  productId: string;
  quantity: number;
}

export interface ReservationResult {
  success: boolean;
  reservedItems?: Array<{
    productId: string;
    quantity: number;
    previousReserved: number;
    newReserved: number;
  }>;
  failedItems?: Array<{
    productId: string;
    requested: number;
    available: number;
  }>;
}

export const inventoryService = {
  async reserveInventory(
    items: ReservationItem[],
    orderId: string,
    userId: string
  ): Promise<ReservationResult> {
    const inst = instrument("inventoryService.reserveInventory", { orderId, itemCount: items.length });

    try {
      const results = await prisma.$transaction(async (tx) => {
        const reservedItems: ReservationResult["reservedItems"] = [];
        const failedItems: ReservationResult["failedItems"] = [];

        for (const item of items) {
          const inventory = await tx.inventory.findUnique({
            where: { productId: item.productId },
          });

          if (!inventory) {
            failedItems.push({
              productId: item.productId,
              requested: item.quantity,
              available: 0,
            });
            continue;
          }

          const availableQuantity = inventory.quantity - inventory.reserved;

          if (availableQuantity < item.quantity) {
            failedItems.push({
              productId: item.productId,
              requested: item.quantity,
              available: availableQuantity,
            });
            continue;
          }

          const previousReserved = inventory.reserved;
          const updatedInventory = await tx.inventory.update({
            where: { productId: item.productId },
            data: {
              reserved: { increment: item.quantity },
            },
          });

          reservedItems.push({
            productId: item.productId,
            quantity: item.quantity,
            previousReserved,
            newReserved: updatedInventory.reserved,
          });

          await tx.auditLog.create({
            data: {
              userId,
              action: "INVENTORY_RESERVED",
              metadata: JSON.stringify({
                orderId,
                productId: item.productId,
                quantity: item.quantity,
                previousReserved,
                newReserved: updatedInventory.reserved,
              }),
            },
          });
        }

        return { reservedItems, failedItems };
      }, {
        isolationLevel: "Serializable",
        timeout: 10000,
      });

      if (results.failedItems.length > 0) {
        return inst.success({
          success: false,
          reservedItems: results.reservedItems,
          failedItems: results.failedItems,
        });
      }

      return inst.success({
        success: true,
        reservedItems: results.reservedItems,
      });
    } catch (error) {
      return inst.error(error as Error);
    }
  },

  async releaseReservation(
    items: ReservationItem[],
    reason: "CANCELLED" | "EXPIRED"
  ): Promise<boolean> {
    const inst = instrument("inventoryService.releaseReservation", { reason });

    try {
      await prisma.$transaction(async (tx) => {
        for (const item of items) {
          await tx.inventory.update({
            where: { productId: item.productId },
            data: {
              reserved: { decrement: item.quantity },
            },
          });

          await tx.auditLog.create({
            data: {
              action: "INVENTORY_RELEASED",
              metadata: JSON.stringify({
                productId: item.productId,
                quantity: item.quantity,
                reason,
              }),
            },
          });
        }
      });

      return inst.success(true);
    } catch (error) {
      return inst.error(error as Error);
    }
  },

  async confirmReservation(items: ReservationItem[]): Promise<boolean> {
    const inst = instrument("inventoryService.confirmReservation");

    try {
      await prisma.$transaction(async (tx) => {
        for (const item of items) {
          const inventory = await tx.inventory.findUnique({
            where: { productId: item.productId },
          });

          if (!inventory) continue;

          await tx.inventory.update({
            where: { productId: item.productId },
            data: {
              quantity: { decrement: item.quantity },
              reserved: { decrement: item.quantity },
            },
          });

          await tx.auditLog.create({
            data: {
              action: "INVENTORY_CONFIRMED",
              metadata: JSON.stringify({
                productId: item.productId,
                quantity: item.quantity,
              }),
            },
          });
        }
      });

      return inst.success(true);
    } catch (error) {
      return inst.error(error as Error);
    }
  },

  async validateAvailability(
    items: ReservationItem[]
  ): Promise<{
    available: boolean;
    items: Array<{
      productId: string;
      requested: number;
      available: number;
    }>;
  }> {
    const inst = instrument("inventoryService.validateAvailability");

    try {
      const results = await Promise.all(
        items.map(async (item) => {
          const inventory = await prisma.inventory.findUnique({
            where: { productId: item.productId },
          });

          const available = inventory
            ? inventory.quantity - inventory.reserved
            : 0;

          return {
            productId: item.productId,
            requested: item.quantity,
            available,
            isAvailable: available >= item.quantity,
          };
        })
      );

      const available = results.every((r) => r.isAvailable);

      return inst.success({
        available,
        items: results.map(({ productId, requested, available }) => ({
          productId,
          requested,
          available,
        })),
      });
    } catch (error) {
      return inst.error(error as Error);
    }
  },

  async getLowStockProducts(threshold: number = 10) {
    const inst = instrument("inventoryService.getLowStockProducts");

    try {
      const products = await prisma.inventory.findMany({
        where: {
          quantity: { lte: threshold },
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
            },
          },
        },
        orderBy: { quantity: "asc" },
      });

      return inst.success(products);
    } catch (error) {
      return inst.error(error as Error);
    }
  },
};