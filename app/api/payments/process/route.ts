import { type NextRequest, NextResponse } from "next/server"

interface PaymentData {
  paymentMethod: "card" | "pse"
  amount: number
  currency: string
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
  }
  cardInfo?: {
    cardNumber: string
    expiryDate: string
    cvv: string
    cardName: string
  }
}

export async function POST(request: NextRequest) {
  try {
    const paymentData: PaymentData = await request.json()

    if (!paymentData.customerInfo.email || !paymentData.amount) {
      return NextResponse.json({ error: "Datos de pago incompletos" }, { status: 400 })
    }

    console.log("Processing payment:", paymentData)

    // Simular tiempo de procesamiento
    await new Promise((resolve) => setTimeout(resolve, 2000))

    const paymentResult = {
      success: true,
      transactionId: `TXN_${Date.now()}`,
      orderId: `ORD_${Date.now()}`,
      amount: paymentData.amount,
      currency: paymentData.currency,
      status: "approved",
      paymentMethod: paymentData.paymentMethod,
      timestamp: new Date().toISOString(),
    }

    return NextResponse.json(paymentResult)
  } catch (error) {
    console.error("Payment processing error:", error)
    return NextResponse.json({ error: "Error procesando el pago" }, { status: 500 })
  }
}
