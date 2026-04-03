import { type NextRequest, NextResponse } from "next/server"

interface OrderItem {
  id: string
  name: string
  price: number
  quantity: number
  selectedColor: string
  selectedSize: string
  image: string
}

interface OrderData {
  items: OrderItem[]
  customerInfo: {
    email: string
    firstName: string
    lastName: string
    phone: string
  }
  shippingAddress: {
    address: string
    city: string
    state: string
    zipCode: string
    country: string
    notes?: string
  }
  totals: {
    subtotal: number
    shipping: number
    tax: number
    total: number
  }
  paymentInfo: {
    transactionId: string
    paymentMethod: string
    status: string
  }
}

export async function POST(request: NextRequest) {
  try {
    const orderData: OrderData = await request.json()

    if (!orderData.items.length || !orderData.customerInfo.email) {
      return NextResponse.json({ error: "Datos de orden incompletos" }, { status: 400 })
    }

    const order = {
      id: `ORD_${Date.now()}`,
      orderNumber: `CB-${Date.now().toString().slice(-6)}`,
      ...orderData,
      status: "confirmed",
      createdAt: new Date().toISOString(),
      estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    }

    console.log("Order created:", order)

    console.log(`Sending confirmation email to: ${orderData.customerInfo.email}`)

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        estimatedDelivery: order.estimatedDelivery,
      },
    })
  } catch (error) {
    console.error("Order creation error:", error)
    return NextResponse.json({ error: "Error creando la orden" }, { status: 500 })
  }
}
