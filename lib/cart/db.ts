import { prisma } from "@/lib/prisma"
import type { CartItemData } from "./redis"
import { getMainImageUrl } from "@/lib/utils/image"

const CART_EXPIRY_DAYS = 4
const CART_EXPIRY_MS = CART_EXPIRY_DAYS * 24 * 60 * 60 * 1000

export interface DbCartItem {
  id: string
  productId: string
  name: string
  price: number
  originalPrice?: number
  image: string
  selectedColor: string
  selectedSize: string
  quantity: number
  stock: number
}

export interface DbCart {
  id: string
  sessionId: string | null
  userId: string | null
  status: string
  items: DbCartItem[]
  updatedAt: Date
}

function getExpiryDate(): Date {
  return new Date(Date.now() + CART_EXPIRY_MS)
}

export async function getCartBySession(sessionId: string): Promise<DbCart | null> {
  const cart = await prisma.cart.findFirst({
    where: {
      sessionId,
      status: "ACTIVE",
      expiresAt: { gt: new Date() },
    },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              price: true,
              images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
            },
          },
          variant: {
            include: {
              inventory: { select: { quantity: true, reserved: true } },
            },
          },
        },
      },
    },
  })

  if (!cart) return null

  return {
    id: cart.id,
    sessionId: cart.sessionId,
    userId: cart.userId,
    status: cart.status,
    updatedAt: cart.updatedAt,
    items: cart.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.product.name,
      price: Number(item.product.price),
      image: getMainImageUrl(item.product.images) || "",
      selectedColor: item.selectedColor,
      selectedSize: item.selectedSize,
      quantity: item.quantity,
      stock: item.variant
        ? (item.variant.inventory?.quantity || 0) - (item.variant.inventory?.reserved || 0)
        : 0,
    })),
  }
}

export async function getCartByUser(userId: string): Promise<DbCart | null> {
  const cart = await prisma.cart.findFirst({
    where: {
      userId,
      status: "ACTIVE",
      expiresAt: { gt: new Date() },
    },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              price: true,
              images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
            },
          },
          variant: {
            include: {
              inventory: { select: { quantity: true, reserved: true } },
            },
          },
        },
      },
    },
  })

  if (!cart) return null

  return {
    id: cart.id,
    sessionId: cart.sessionId,
    userId: cart.userId,
    status: cart.status,
    updatedAt: cart.updatedAt,
    items: cart.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.product.name,
      price: Number(item.product.price),
      originalPrice: undefined,
      image: getMainImageUrl(item.product.images) || "",
      selectedColor: item.selectedColor,
      selectedSize: item.selectedSize,
      quantity: item.quantity,
      stock: item.variant
        ? (item.variant.inventory?.quantity || 0) - (item.variant.inventory?.reserved || 0)
        : 0,
    })),
  }
}

export async function syncCartToDb(
  sessionId: string,
  items: CartItemData[],
  userId?: string,
): Promise<DbCart> {
  const expiresAt = getExpiryDate()

  const existingCart = await prisma.cart.findFirst({
    where: userId
      ? { userId, status: "ACTIVE" }
      : { sessionId, status: "ACTIVE" },
  })

  if (existingCart) {
    await prisma.cartItem.deleteMany({ where: { cartId: existingCart.id } })

    const cartItems = []
    for (const item of items) {
      const variant = await prisma.productVariant.findFirst({
        where: {
          productId: item.productId,
          color: item.selectedColor,
          size: item.selectedSize,
        },
        select: { id: true },
      })
      cartItems.push({
        cartId: existingCart.id,
        productId: item.productId,
        quantity: item.quantity,
        variantId: variant?.id || null,
      })
    }

    await prisma.cartItem.createMany({ data: cartItems })

    const updatedCart = await prisma.cart.update({
      where: { id: existingCart.id },
      data: { expiresAt, updatedAt: new Date() },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
              },
            },
            variant: {
              include: {
                inventory: { select: { quantity: true, reserved: true } },
              },
            },
          },
        },
      },
    })

    return {
      id: updatedCart.id,
      sessionId: updatedCart.sessionId,
      userId: updatedCart.userId,
      status: updatedCart.status,
      updatedAt: updatedCart.updatedAt,
      items: updatedCart.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        name: item.product.name,
        price: Number(item.product.price),
        image: getMainImageUrl(item.product.images) || "",
        selectedColor: item.selectedColor,
        selectedSize: item.selectedSize,
        quantity: item.quantity,
        stock: item.variant
          ? (item.variant.inventory?.quantity || 0) - (item.variant.inventory?.reserved || 0)
          : 0,
      })),
    }
  }

  const newItemsWithVariants = []
  for (const item of items) {
    const variant = await prisma.productVariant.findFirst({
      where: {
        productId: item.productId,
        color: item.selectedColor,
        size: item.selectedSize,
      },
      select: { id: true },
    })
    newItemsWithVariants.push({
      productId: item.productId,
      quantity: item.quantity,
      variantId: variant?.id || null,
    })
  }

  const newCart = await prisma.cart.create({
    data: {
      sessionId,
      userId,
      status: "ACTIVE",
      expiresAt,
      items: {
        create: newItemsWithVariants,
      },
    },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              price: true,
              images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
            },
          },
          variant: {
            include: {
              inventory: { select: { quantity: true, reserved: true } },
            },
          },
        },
      },
    },
  })

  return {
    id: newCart.id,
    sessionId: newCart.sessionId,
    userId: newCart.userId,
    status: newCart.status,
    updatedAt: newCart.updatedAt,
    items: newCart.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.product.name,
      price: Number(item.product.price),
      image: getMainImageUrl(item.product.images) || "",
      selectedColor: item.selectedColor,
      selectedSize: item.selectedSize,
      quantity: item.quantity,
      stock: item.variant
        ? (item.variant.inventory?.quantity || 0) - (item.variant.inventory?.reserved || 0)
        : 0,
    })),
  }
}

export async function mergeUserCart(
  userId: string,
  sessionId: string,
  sessionItems: CartItemData[],
): Promise<DbCart> {
  const userCart = await getCartByUser(userId)

  const mergedItems = userCart
    ? [...userCart.items]
    : ([] as DbCartItem[])

  for (const sessionItem of sessionItems) {
    const existingIndex = mergedItems.findIndex(
      (i) =>
        i.productId === sessionItem.productId &&
        i.selectedColor === sessionItem.selectedColor &&
        i.selectedSize === sessionItem.selectedSize,
    )
    if (existingIndex !== -1) {
      mergedItems[existingIndex].quantity += sessionItem.quantity
    } else {
      mergedItems.push({
        id: "",
        ...sessionItem,
      })
    }
  }

  const expiresAt = getExpiryDate()

  let cart = await prisma.cart.findFirst({
    where: { userId, status: "ACTIVE" },
  })

  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } })
    const cartItems = []
    for (const item of mergedItems) {
      const variant = await prisma.productVariant.findFirst({
        where: {
          productId: item.productId,
          color: item.selectedColor,
          size: item.selectedSize,
        },
        select: { id: true },
      })
      cartItems.push({
        cartId: cart!.id,
        productId: item.productId,
        quantity: item.quantity,
        variantId: variant?.id || null,
      })
    }
    await prisma.cartItem.createMany({ data: cartItems })
    cart = await prisma.cart.update({
      where: { id: cart.id },
      data: {
        sessionId,
        expiresAt,
        updatedAt: new Date(),
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
              },
            },
            variant: {
              include: {
                inventory: { select: { quantity: true, reserved: true } },
              },
            },
          },
        },
      },
    })
  } else {
    const itemsWithVariants = []
    for (const item of mergedItems) {
      const variant = await prisma.productVariant.findFirst({
        where: {
          productId: item.productId,
          color: item.selectedColor,
          size: item.selectedSize,
        },
        select: { id: true },
      })
      itemsWithVariants.push({
        productId: item.productId,
        quantity: item.quantity,
        variantId: variant?.id || null,
      })
    }
    cart = await prisma.cart.create({
      data: {
        sessionId,
        userId,
        status: "ACTIVE",
        expiresAt,
        items: {
          create: itemsWithVariants,
        },
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
              },
            },
            variant: {
              include: {
                inventory: { select: { quantity: true, reserved: true } },
              },
            },
          },
        },
      },
    })
  }

  return {
    id: cart.id,
    sessionId: cart.sessionId,
    userId: cart.userId,
    status: cart.status,
    updatedAt: cart.updatedAt,
    items: cart.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.product.name,
      price: Number(item.product.price),
      image: getMainImageUrl(item.product.images) || "",
      selectedColor: item.selectedColor,
      selectedSize: item.selectedSize,
      quantity: item.quantity,
      stock: item.variant
        ? (item.variant.inventory?.quantity || 0) - (item.variant.inventory?.reserved || 0)
        : 0,
    })),
  }
}

export async function convertCartToAbandoned(userId: string): Promise<void> {
  await prisma.cart.updateMany({
    where: { userId, status: "ACTIVE" },
    data: { status: "ABANDONED" },
  })
}

export async function cleanupExpiredCarts(): Promise<number> {
  const result = await prisma.cart.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  })
  return result.count
}