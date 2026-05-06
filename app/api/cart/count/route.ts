import { NextResponse } from "next/server"
import { getCart } from "@/lib/cart/service"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const { items } = await getCart()
    const count = items.reduce((sum, item) => sum + item.quantity, 0)
    
    return NextResponse.json({ count })
  } catch (error) {
    console.error("Error getting cart count:", error)
    return NextResponse.json({ count: 0 })
  }
}