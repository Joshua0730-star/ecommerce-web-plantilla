export interface EmailResult {
  success: boolean
  messageId?: string
  error?: string
}

export interface SendEmailOptions {
  to: string | string[]
  subject: string
  html: string
  text?: string
}

export interface OrderItem {
  productName: string
  quantity: number
  price: number
  image?: string
}

export interface OrderEmailData {
  orderId: string
  orderNumber: string
  customerName?: string
  customerEmail: string
  items: OrderItem[]
  subtotal: number
  shipping: number
  total: number
  currency?: string
  shippingAddress?: {
    line1: string
    line2?: string | null
    city: string
    state?: string | null
    postalCode?: string | null
  } | null
}

export interface AbandonedCartEmailData {
  cartId: string
  customerName?: string
  items: OrderItem[]
  totalValue: number
}
