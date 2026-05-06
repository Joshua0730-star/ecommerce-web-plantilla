import { NextResponse } from "next/server"
import { getCart } from "@/lib/cart/service"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const { items } = await getCart()
    return NextResponse.json({ items })
  } catch (error) {
    console.error("Error getting cart:", error)
    return NextResponse.json({ items: [] }, { status: 500 })
  }
}