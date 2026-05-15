import { NextResponse } from "next/server"
import { getCartItems } from "@/app/actions/cart"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const items = await getCartItems()
    const count = items.length

    return NextResponse.json({ count })
  } catch (error) {
    return NextResponse.json({ count: 0 })
  }
}