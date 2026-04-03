export function validateCardNumber(cardNumber: string): boolean {
  // Remover espacios y guiones
  const cleaned = cardNumber.replace(/[\s-]/g, "")

  // Verificar que solo contenga números
  if (!/^\d+$/.test(cleaned)) return false

  // Verificar longitud (13-19 dígitos)
  if (cleaned.length < 13 || cleaned.length > 19) return false

  // Algoritmo de Luhn para validación básica
  let sum = 0
  let isEven = false

  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = Number.parseInt(cleaned[i])

    if (isEven) {
      digit *= 2
      if (digit > 9) digit -= 9
    }

    sum += digit
    isEven = !isEven
  }

  return sum % 10 === 0
}

export function validateExpiryDate(expiryDate: string): boolean {
  const match = expiryDate.match(/^(\d{2})\/(\d{2})$/)
  if (!match) return false

  const month = Number.parseInt(match[1])
  const year = Number.parseInt(match[2]) + 2000

  if (month < 1 || month > 12) return false

  const now = new Date()
  const expiry = new Date(year, month - 1)

  return expiry > now
}

export function validateCVV(cvv: string): boolean {
  return /^\d{3,4}$/.test(cvv)
}

export function formatCardNumber(cardNumber: string): string {
  const cleaned = cardNumber.replace(/[\s-]/g, "")
  const groups = cleaned.match(/.{1,4}/g) || []
  return groups.join(" ").substr(0, 19) // Máximo 16 dígitos + 3 espacios
}

export function formatExpiryDate(expiryDate: string): string {
  const cleaned = expiryDate.replace(/\D/g, "")
  if (cleaned.length >= 2) {
    return cleaned.substr(0, 2) + (cleaned.length > 2 ? "/" + cleaned.substr(2, 2) : "")
  }
  return cleaned
}

export function getCardType(cardNumber: string): string {
  const cleaned = cardNumber.replace(/[\s-]/g, "")

  if (/^4/.test(cleaned)) return "visa"
  if (/^5[1-5]/.test(cleaned)) return "mastercard"
  if (/^3[47]/.test(cleaned)) return "amex"

  return "unknown"
}

export function formatPrice(price: number, currency = "COP"): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(price)
}
