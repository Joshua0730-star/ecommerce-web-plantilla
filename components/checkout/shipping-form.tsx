"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, CreditCard, ArrowRight, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createCheckoutSession,
  type ShippingData,
} from "@/app/actions/checkout";

const shippingSchema = z.object({
  firstName: z.string().min(1, "Nombre requerido").max(80),
  lastName: z.string().min(1, "Apellido requerido").max(80),
  email: z.string().email("Email inválido"),
  phone: z.string().min(5, "Teléfono requerido").max(30),
  address: z.string().min(5, "Dirección requerida").max(200),
  city: z.string().min(2, "Ciudad requerida").max(100),
  state: z.string().max(100).optional().default(""),
  zipCode: z.string().max(20).optional().default(""),
  country: z.string().max(60).optional().default("CO"),
  notes: z.string().max(500).optional(),
});

type FormData = z.infer<typeof shippingSchema>;

interface ShippingFormProps {
  defaultEmail?: string;
  defaultName?: string;
}

export function ShippingForm({ defaultEmail, defaultName }: ShippingFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      firstName: defaultName?.split(" ")[0] || "",
      lastName: defaultName?.split(" ").slice(1).join(" ") || "",
      email: defaultEmail || "",
      country: "CO",
      state: "",
      zipCode: "",
    },
  });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    setServerError(null);

    try {
      const result = await createCheckoutSession(data as ShippingData);

      if (!result.success) {
        setServerError(result.error);
        setIsLoading(false);
        return;
      }

      if (!result.checkoutUrl) {
        setServerError(
          "No se pudo generar el enlace de pago. Intenta de nuevo.",
        );
        setIsLoading(false);
        return;
      }

      window.location.href = result.checkoutUrl;
    } catch (err) {
      console.error("Checkout error:", err);
      setServerError(
        err instanceof Error
          ? err.message
          : "Error inesperado. Intenta de nuevo.",
      );
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {serverError && (
        <div className="flex items-start gap-3 p-4 border border-destructive/50 bg-destructive/10 rounded-lg">
          <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-destructive">Error</p>
            <p className="text-sm text-destructive/80">{serverError}</p>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold mb-4">Información de contacto</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName">Nombre *</Label>
            <Input
              id="firstName"
              placeholder="Juan"
              {...register("firstName")}
              disabled={isLoading}
            />
            {errors.firstName && (
              <p className="text-sm text-destructive">
                {errors.firstName.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName">Apellido *</Label>
            <Input
              id="lastName"
              placeholder="Pérez"
              {...register("lastName")}
              disabled={isLoading}
            />
            {errors.lastName && (
              <p className="text-sm text-destructive">
                {errors.lastName.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              placeholder="juan@ejemplo.com"
              {...register("email")}
              disabled={isLoading}
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Teléfono *</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+57 300 123 4567"
              {...register("phone")}
              disabled={isLoading}
            />
            {errors.phone && (
              <p className="text-sm text-destructive">{errors.phone.message}</p>
            )}
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">Dirección de envío</h2>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="address">Dirección *</Label>
            <Input
              id="address"
              placeholder="Calle 123 #45-67, Apto 101"
              {...register("address")}
              disabled={isLoading}
            />
            {errors.address && (
              <p className="text-sm text-destructive">
                {errors.address.message}
              </p>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">Ciudad *</Label>
              <Input
                id="city"
                placeholder="Bogotá"
                {...register("city")}
                disabled={isLoading}
              />
              {errors.city && (
                <p className="text-sm text-destructive">
                  {errors.city.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">Departamento</Label>
              <Input
                id="state"
                placeholder="Cundinamarca"
                {...register("state")}
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="zipCode">Código postal</Label>
              <Input
                id="zipCode"
                placeholder="110111"
                {...register("zipCode")}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">País</Label>
              <Input
                id="country"
                placeholder="CO"
                {...register("country")}
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notas adicionales (opcional)</Label>
            <Textarea
              id="notes"
              placeholder="Instrucciones especiales de entrega..."
              {...register("notes")}
              disabled={isLoading}
              rows={3}
            />
          </div>
        </div>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Procesando...
          </>
        ) : (
          <>
            <CreditCard className="mr-2 h-4 w-4" />
            Continuar al pago
            <ArrowRight className="ml-2 h-4 w-4" />
          </>
        )}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        Serás redirigido a Wompi para completar el pago (Nequi, PSE, tarjetas).
      </p>
    </form>
  );
}
