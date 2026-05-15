const DECIMAL_CURRENCIES = ["BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"]

export function isZeroDecimalCurrency(currency: string): boolean {
  return DECIMAL_CURRENCIES.includes(currency.toUpperCase())
}

export function normalizeToStripe(amount: number, currency = "COP"): number {
  return Math.round(amount * 100)
}

export function normalizeFromStripe(amount: number, currency = "COP"): number {
  return amount / 100
}

export function formatPriceCOP(price: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(price)
}

export function calculateDiscountPercentage(originalPrice: number, currentPrice: number): number {
  if (!originalPrice || originalPrice <= 0) return 0
  return Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
}

export function calculateSubtotal(price: number, quantity: number): number {
  return price * quantity
}

export function calculateTax(subtotal: number, taxRate = 0.19): number {
  return Math.round(subtotal * taxRate)
}

export function calculateShipping(subtotal: number, freeShippingThreshold = 50000, shippingCost = 8000): number {
  return subtotal >= freeShippingThreshold ? 0 : shippingCost
}

export function calculateTotal(subtotal: number, shipping: number, tax: number, discount = 0): number {
  return subtotal + shipping + tax - discount
}