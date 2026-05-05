let clientIdCounter = 0

export function generateId(prefix: string = "id"): string {
  if (typeof window !== "undefined") {
    clientIdCounter++
    return `${prefix}-${clientIdCounter}-${Math.random().toString(36).slice(2, 9)}`
  }
  return `${prefix}-ssr-${Math.random().toString(36).slice(2, 9)}`
}

export function generateToastId(): string {
  return generateId("toast")
}

export function generateCartId(): string {
  return generateId("cart")
}