"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Lock, CreditCard, Building2, Smartphone, CheckCircle2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useCart } from "@/contexts/app-context"
import {
  validateCardNumber,
  validateExpiryDate,
  validateCVV,
  formatCardNumber,
  formatExpiryDate,
  getCardType,
} from "@/lib/payment-utils"

export default function PaymentPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { clearCart } = useCart()
  const [orderData, setOrderData] = useState<any>(null)
  const [paymentMethod, setPaymentMethod] = useState("card")
  const [isProcessing, setIsProcessing] = useState(false)
  const [paymentError, setPaymentError] = useState("")
  const [isConfirmingStripe, setIsConfirmingStripe] = useState(false)

  // Card payment state
  const [cardData, setCardData] = useState({
    cardNumber: "",
    expiryDate: "",
    cvv: "",
    cardName: "",
  })
  const [cardType, setCardType] = useState("unknown")
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({})

  // PSE payment state
  const [pseData, setPseData] = useState({
    bank: "",
    documentType: "CC",
    documentNumber: "",
  })

  useEffect(() => {
    const savedOrderData = sessionStorage.getItem("orderData")
    const returnStatus = searchParams.get("status")

    if (!savedOrderData && returnStatus !== "success") {
      router.push("/cart")
      return
    }

    if (savedOrderData) {
      setOrderData(JSON.parse(savedOrderData))
    }
  }, [router, searchParams])

  useEffect(() => {
    const status = searchParams.get("status")
    if (status === "cancelled") {
      setPaymentError("Tu pago fue cancelado. Puedes intentarlo nuevamente.")
    }

    if (status !== "success" || isConfirmingStripe) {
      return
    }

    const sessionId = searchParams.get("session_id")
    const orderId = searchParams.get("order")

    if (!sessionId || !orderId) {
      setPaymentError("No se pudo confirmar el pago de Stripe: faltan datos de retorno.")
      return
    }

    setIsConfirmingStripe(true)

    const pendingStripe = sessionStorage.getItem("pendingStripeOrder")
    const pendingStripeData = pendingStripe ? JSON.parse(pendingStripe) : null

    fetch("/api/payments/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, sessionId }),
    })
      .then(async (res) => {
        const payload = await res.json().catch(() => ({}))
        if (!res.ok || !payload?.success) {
          throw new Error(payload?.error || "Stripe no confirmó el pago")
        }

        sessionStorage.setItem(
          "orderConfirmation",
          JSON.stringify({
            orderNumber: orderId,
            orderData: orderData ?? pendingStripeData?.orderData,
            paymentMethod: "card",
            paymentDate: new Date().toISOString(),
            transactionId: payload.transactionId,
          }),
        )

        clearCart()
        sessionStorage.removeItem("orderData")
        sessionStorage.removeItem("pendingStripeOrder")
        router.replace(`/order-confirmation?order=${orderId}`)
      })
      .catch((confirmError: any) => {
        setPaymentError(confirmError?.message || "No se pudo confirmar el pago")
      })
      .finally(() => {
        setIsConfirmingStripe(false)
      })
  }, [clearCart, isConfirmingStripe, orderData, router, searchParams])

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  const handleCardInputChange = (field: string, value: string) => {
    setCardData((prev) => ({ ...prev, [field]: value }))
    setPaymentError("")

    if (cardErrors[field]) {
      setCardErrors((prev) => ({ ...prev, [field]: "" }))
    }

    if (field === "cardNumber") {
      const formatted = formatCardNumber(value)
      setCardData((prev) => ({ ...prev, [field]: formatted }))
      setCardType(getCardType(value))
    }

    if (field === "expiryDate") {
      const formatted = formatExpiryDate(value)
      setCardData((prev) => ({ ...prev, [field]: formatted }))
    }
  }

  const validateCardPayment = (): boolean => {
    const errors: Record<string, string> = {}

    if (!cardData.cardNumber) {
      errors.cardNumber = "Número de tarjeta requerido"
    } else if (!validateCardNumber(cardData.cardNumber)) {
      errors.cardNumber = "Número de tarjeta inválido"
    }

    if (!cardData.expiryDate) {
      errors.expiryDate = "Fecha requerida"
    } else if (!validateExpiryDate(cardData.expiryDate)) {
      errors.expiryDate = "Fecha inválida o expirada"
    }

    if (!cardData.cvv) {
      errors.cvv = "CVV requerido"
    } else if (!validateCVV(cardData.cvv)) {
      errors.cvv = "CVV inválido"
    }

    if (!cardData.cardName) {
      errors.cardName = "Nombre requerido"
    }

    setCardErrors(errors)
    return Object.keys(errors).length === 0
  }

  const validatePSEPayment = (): boolean => {
    if (!pseData.bank) {
      setPaymentError("Por favor selecciona tu banco")
      return false
    }
    if (!pseData.documentNumber) {
      setPaymentError("Por favor ingresa tu número de documento")
      return false
    }
    return true
  }

  const processPayment = async () => {
    setPaymentError("")

    // Validate based on payment method
    if (paymentMethod === "card" && !validateCardPayment()) {
      return
    }

    if (paymentMethod === "pse" && !validatePSEPayment()) {
      return
    }

    setIsProcessing(true)

    try {
      const formData = orderData?.formData ?? {}
      const items = (orderData?.items ?? []).map((item: any) => ({
        id: item.id,
        quantity: item.quantity,
      }))

      const createOrderRes = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          shippingAddress: {
            address: formData.address,
            city: formData.city,
            state: formData.state,
            zipCode: formData.zipCode,
            country: formData.country,
            notes: formData.notes,
          },
          customerInfo: {
            email: formData.email,
            firstName: formData.firstName,
            lastName: formData.lastName,
            phone: formData.phone,
          },
          totals: orderData?.totals,
        }),
      })

      const createOrderData = await createOrderRes.json()
      if (!createOrderRes.ok || !createOrderData?.order?.id) {
        throw new Error(createOrderData?.error || "No se pudo crear la orden")
      }

      const paymentRes = await fetch("/api/payments/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: createOrderData.order.id,
          paymentMethod,
          successUrl: `${window.location.origin}/payment?status=success&order=${createOrderData.order.id}&session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${window.location.origin}/payment?status=cancelled&order=${createOrderData.order.id}`,
        }),
      })

      const paymentData = await paymentRes.json()
      if (!paymentRes.ok || !paymentData?.success) {
        throw new Error(paymentData?.error || "No se pudo procesar el pago")
      }

      const orderNumber = createOrderData.order.id

      if (paymentData?.requiresAction && paymentData?.checkoutUrl) {
        sessionStorage.setItem(
          "pendingStripeOrder",
          JSON.stringify({
            orderId: orderNumber,
            orderData,
          }),
        )
        window.location.href = paymentData.checkoutUrl
        return
      }

      // Guardar confirmación del pedido
      sessionStorage.setItem(
        "orderConfirmation",
        JSON.stringify({
          orderNumber,
          orderData,
          paymentMethod,
          paymentDate: new Date().toISOString(),
          transactionId: paymentData.transactionId,
        }),
      )

      // Limpiar carrito
      clearCart()

      // Limpiar datos del pedido
      sessionStorage.removeItem("orderData")

      // Redirigir a confirmación
      router.push(`/order-confirmation?order=${orderNumber}`)
    } catch (error: any) {
      setPaymentError(error.message || "Error al procesar el pago. Por favor intenta nuevamente.")
    } finally {
      setIsProcessing(false)
    }
  }

  if (!orderData || isConfirmingStripe) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{isConfirmingStripe ? "Confirmando pago con Stripe..." : "Cargando información del pedido..."}</p>
        </div>
      </div>
    )
  }

  const { totals } = orderData

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button variant="ghost" asChild className="mb-6">
            <Link href="/checkout">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver al checkout
            </Link>
          </Button>

          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Lock className="h-5 w-5 text-accent" />
              <span className="text-sm text-muted-foreground">Pago seguro encriptado</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              Pasarela de <span className="font-serif italic text-accent">pago</span>
            </h1>
            <p className="text-muted-foreground mt-2">Completa tu pago de forma segura</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Payment Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Payment Method Selection */}
            <Card>
              <CardHeader>
                <CardTitle>Selecciona tu método de pago</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3 border border-border rounded-lg p-4 hover:bg-muted/50 cursor-pointer">
                      <RadioGroupItem value="card" id="card" />
                      <Label htmlFor="card" className="flex items-center gap-3 cursor-pointer flex-1">
                        <CreditCard className="h-5 w-5 text-accent" />
                        <div>
                          <div className="font-medium">Tarjeta de crédito/débito</div>
                          <div className="text-sm text-muted-foreground">Visa, Mastercard, American Express</div>
                        </div>
                      </Label>
                    </div>

                    <div className="flex items-center space-x-3 border border-border rounded-lg p-4 hover:bg-muted/50 cursor-pointer">
                      <RadioGroupItem value="pse" id="pse" />
                      <Label htmlFor="pse" className="flex items-center gap-3 cursor-pointer flex-1">
                        <Building2 className="h-5 w-5 text-accent" />
                        <div>
                          <div className="font-medium">PSE</div>
                          <div className="text-sm text-muted-foreground">Pago seguro en línea con tu banco</div>
                        </div>
                      </Label>
                    </div>

                    <div className="flex items-center space-x-3 border border-border rounded-lg p-4 hover:bg-muted/50 cursor-pointer opacity-50">
                      <RadioGroupItem value="nequi" id="nequi" disabled />
                      <Label htmlFor="nequi" className="flex items-center gap-3 cursor-not-allowed flex-1">
                        <Smartphone className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <div className="font-medium">Nequi / Daviplata</div>
                          <div className="text-sm text-muted-foreground">Próximamente disponible</div>
                        </div>
                      </Label>
                    </div>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>

            {/* Payment Details */}
            {paymentMethod === "card" && (
              <Card>
                <CardHeader>
                  <CardTitle>Información de la tarjeta</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="cardNumber">Número de tarjeta *</Label>
                    <div className="relative">
                      <Input
                        id="cardNumber"
                        value={cardData.cardNumber}
                        onChange={(e) => handleCardInputChange("cardNumber", e.target.value)}
                        placeholder="1234 5678 9012 3456"
                        maxLength={19}
                        className={cardErrors.cardNumber ? "border-destructive" : ""}
                      />
                      {cardType !== "unknown" && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <span className="text-xs font-bold uppercase text-muted-foreground">{cardType}</span>
                        </div>
                      )}
                    </div>
                    {cardErrors.cardNumber && <p className="text-sm text-destructive mt-1">{cardErrors.cardNumber}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="expiryDate">Vencimiento *</Label>
                      <Input
                        id="expiryDate"
                        value={cardData.expiryDate}
                        onChange={(e) => handleCardInputChange("expiryDate", e.target.value)}
                        placeholder="MM/AA"
                        maxLength={5}
                        className={cardErrors.expiryDate ? "border-destructive" : ""}
                      />
                      {cardErrors.expiryDate && (
                        <p className="text-sm text-destructive mt-1">{cardErrors.expiryDate}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="cvv">CVV *</Label>
                      <Input
                        id="cvv"
                        type="password"
                        value={cardData.cvv}
                        onChange={(e) => handleCardInputChange("cvv", e.target.value)}
                        placeholder="123"
                        maxLength={4}
                        className={cardErrors.cvv ? "border-destructive" : ""}
                      />
                      {cardErrors.cvv && <p className="text-sm text-destructive mt-1">{cardErrors.cvv}</p>}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="cardName">Nombre en la tarjeta *</Label>
                    <Input
                      id="cardName"
                      value={cardData.cardName}
                      onChange={(e) => handleCardInputChange("cardName", e.target.value)}
                      placeholder="JUAN PEREZ"
                      className={cardErrors.cardName ? "border-destructive" : ""}
                    />
                    {cardErrors.cardName && <p className="text-sm text-destructive mt-1">{cardErrors.cardName}</p>}
                  </div>

                  <Alert>
                    <Lock className="h-4 w-4" />
                    <AlertDescription>
                      Tu información está protegida con encriptación SSL de 256 bits. No almacenamos datos de tarjetas.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            )}

            {paymentMethod === "pse" && (
              <Card>
                <CardHeader>
                  <CardTitle>Información PSE</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="bank">Selecciona tu banco *</Label>
                    <select
                      id="bank"
                      value={pseData.bank}
                      onChange={(e) => setPseData((prev) => ({ ...prev, bank: e.target.value }))}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="">Selecciona un banco</option>
                      <option value="bancolombia">Bancolombia</option>
                      <option value="davivienda">Davivienda</option>
                      <option value="bbva">BBVA</option>
                      <option value="banco-bogota">Banco de Bogotá</option>
                      <option value="banco-occidente">Banco de Occidente</option>
                      <option value="banco-popular">Banco Popular</option>
                      <option value="colpatria">Scotiabank Colpatria</option>
                      <option value="av-villas">AV Villas</option>
                      <option value="banco-caja-social">Banco Caja Social</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="documentType">Tipo de documento *</Label>
                    <select
                      id="documentType"
                      value={pseData.documentType}
                      onChange={(e) => setPseData((prev) => ({ ...prev, documentType: e.target.value }))}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="CC">Cédula de Ciudadanía</option>
                      <option value="CE">Cédula de Extranjería</option>
                      <option value="NIT">NIT</option>
                      <option value="TI">Tarjeta de Identidad</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="documentNumber">Número de documento *</Label>
                    <Input
                      id="documentNumber"
                      value={pseData.documentNumber}
                      onChange={(e) => setPseData((prev) => ({ ...prev, documentNumber: e.target.value }))}
                      placeholder="1234567890"
                    />
                  </div>

                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Serás redirigido al portal de tu banco para completar el pago de forma segura.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            )}

            {/* Error Alert */}
            {paymentError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{paymentError}</AlertDescription>
              </Alert>
            )}

            {/* Payment Button */}
            <Button size="lg" className="w-full" onClick={processPayment} disabled={isProcessing}>
              {isProcessing ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                  Procesando pago...
                </>
              ) : (
                <>
                  <Lock className="h-5 w-5 mr-2" />
                  Pagar {formatPrice(totals.total)}
                </>
              )}
            </Button>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <Card>
                <CardHeader>
                  <CardTitle>Resumen del pedido</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>{formatPrice(totals.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Envío</span>
                      <span>{totals.shipping === 0 ? "Gratis" : formatPrice(totals.shipping)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">IVA</span>
                      <span>{formatPrice(totals.tax)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span>{formatPrice(totals.total)}</span>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-muted-foreground">Pago 100% seguro y encriptado</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-muted-foreground">Envío gratis en compras +$50.000</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-muted-foreground">15 días para devoluciones</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
