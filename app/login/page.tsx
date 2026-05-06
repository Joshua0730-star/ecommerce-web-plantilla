"use client"

import { useEffect, useMemo, useState, useTransition } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Home } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"

const loginSchema = z.object({
  email: z
    .string({ required_error: "El email es obligatorio" })
    .trim()
    .email("Email inválido")
    .toLowerCase(),
  password: z
    .string({ required_error: "La contraseña es obligatoria" })
    .min(8, "Mínimo 8 caracteres"),
})

const registerSchema = z.object({
  name: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(2, "Tu nombre completo"),
  email: z
    .string({ required_error: "El email es obligatorio" })
    .trim()
    .email("Email inválido")
    .toLowerCase(),
  password: z
    .string({ required_error: "La contraseña es obligatoria" })
    .min(8, "Mínimo 8 caracteres"),
})

const verifySchema = z.object({
  email: z
    .string({ required_error: "El email es obligatorio" })
    .trim()
    .email("Email inválido")
    .toLowerCase(),
  code: z
    .string({ required_error: "El código es obligatorio" })
    .trim()
    .length(6, "El código debe tener 6 dígitos"),
})

type LoginForm = z.infer<typeof loginSchema>
type RegisterForm = z.infer<typeof registerSchema>
type VerifyForm = z.infer<typeof verifySchema>

function getSafeNextPath(nextParam: string | null) {
  if (!nextParam) return "/account"
  if (!nextParam.startsWith("/") || nextParam.startsWith("//")) return "/account"
  return nextParam
}

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [activeTab, setActiveTab] = useState<"login" | "register" | "verify">("login")
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pendingEmail, setPendingEmail] = useState<string>("")
  const [devCode, setDevCode] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const redirectPath = getSafeNextPath(searchParams.get("next"))

  const showVerifyTab = pendingEmail !== ""

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  })

  const verifyForm = useForm<VerifyForm>({
    resolver: zodResolver(verifySchema),
    defaultValues: { email: "", code: "" },
  })

  const verifyEmailPrefill = useMemo(() => pendingEmail || registerForm.getValues("email"), [pendingEmail, registerForm])

  useEffect(() => {
    if (verifyEmailPrefill) {
      verifyForm.setValue("email", verifyEmailPrefill)
    }
  }, [verifyEmailPrefill, verifyForm])

  const clearBanners = () => {
    setError(null)
    setSuccess(null)
  }

  const submitLogin = (values: LoginForm) => {
    clearBanners()

    startTransition(async () => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        if (res.status === 403) {
          setPendingEmail(values.email)
          verifyForm.setValue("email", values.email)
          setActiveTab("verify")
          setError(data.error ?? "Tu correo no está verificado. Ingresa el código de verificación.")
          return
        }

        setError(data.error ?? "No se pudo iniciar sesión")
        return
      }

      if (redirectPath === "/account" || redirectPath === "/") {
        router.push(redirectPath)
      } else {
        router.push(`/transition?redirect=${encodeURIComponent(redirectPath)}&success=true`)
      }
    })
  }

  const submitRegister = (values: RegisterForm) => {
    clearBanners()

    startTransition(async () => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error ?? "No se pudo crear la cuenta")
        return
      }

      setPendingEmail(values.email)
      verifyForm.setValue("email", values.email)
      if (data.devCode) {
        setDevCode(String(data.devCode))
      }

      setActiveTab("verify")
      setSuccess("Cuenta creada. Verifica tu correo con el código para activar el acceso.")
    })
  }

  const submitVerify = (values: VerifyForm) => {
    clearBanners()

    startTransition(async () => {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error ?? "No se pudo verificar el correo")
        return
      }

      setSuccess("Correo verificado correctamente. Redirigiendo...")
      
      if (redirectPath === "/account" || redirectPath === "/") {
        router.push(redirectPath)
      } else {
        router.push(`/transition?redirect=${encodeURIComponent(redirectPath)}&success=true`)
      }
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/40">
      <div className="container mx-auto max-w-5xl px-4 py-16 grid lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-4">
          <div className="flex gap-2 mb-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">
                <Home className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">Acceso seguro</p>
          <h1 className="text-4xl font-bold leading-tight">
            Ingresa o crea tu cuenta
            <span className="block text-accent font-serif italic">para comprar sin fricción</span>
          </h1>
          <p className="text-muted-foreground max-w-xl">
            Nos aseguramos de mantener una autenticación protegida y robusta para tu confiabilidad. Tus datos son muy
            importantes.
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• Datos encriptados y seguros</li>
            <li>• Rate limiting y validaciones de seguridad</li>
          </ul>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Bienvenido de vuelta</CardTitle>
            <CardDescription>Inicia sesión, crea tu cuenta y verifica tu email.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as typeof activeTab)}>
              <TabsList className={showVerifyTab ? "grid grid-cols-3" : "grid grid-cols-2"}>
                <TabsTrigger value="login">Iniciar sesión</TabsTrigger>
                <TabsTrigger value="register">Crear cuenta</TabsTrigger>
                {showVerifyTab && <TabsTrigger value="verify">Verificar</TabsTrigger>}
              </TabsList>

              {error && (
                <Alert variant="destructive" className="mt-4">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="mt-4">
                  <AlertDescription>{success}</AlertDescription>
                </Alert>
              )}

              {devCode && activeTab === "verify" && (
                <Alert className="mt-4 border-accent/40">
                  <AlertDescription>
                    Código de verificación (solo dev): <strong>{devCode}</strong>
                  </AlertDescription>
                </Alert>
              )}

              <TabsContent value="login" className="mt-6 space-y-4">
                <form className="space-y-4" onSubmit={loginForm.handleSubmit(submitLogin)} noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input id="login-email" type="email" autoComplete="email" disabled={isPending} {...loginForm.register("email")} />
                    {loginForm.formState.errors.email && (
                      <p className="text-sm text-destructive">{loginForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Contraseña</Label>
                    <Input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      disabled={isPending}
                      {...loginForm.register("password")}
                    />
                    {loginForm.formState.errors.password && (
                      <p className="text-sm text-destructive">{loginForm.formState.errors.password.message}</p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={isPending}>
                    {isPending ? "Ingresando..." : "Ingresar"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register" className="mt-6 space-y-4">
                <form className="space-y-4" onSubmit={registerForm.handleSubmit(submitRegister)} noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="reg-name">Nombre completo</Label>
                    <Input id="reg-name" autoComplete="name" disabled={isPending} {...registerForm.register("name")} />
                    {registerForm.formState.errors.name && (
                      <p className="text-sm text-destructive">{registerForm.formState.errors.name.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input id="reg-email" type="email" autoComplete="email" disabled={isPending} {...registerForm.register("email")} />
                    {registerForm.formState.errors.email && (
                      <p className="text-sm text-destructive">{registerForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Contraseña</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      autoComplete="new-password"
                      disabled={isPending}
                      {...registerForm.register("password")}
                    />
                    {registerForm.formState.errors.password && (
                      <p className="text-sm text-destructive">{registerForm.formState.errors.password.message}</p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={isPending}>
                    {isPending ? "Creando cuenta..." : "Crear cuenta"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="verify" className="mt-6 space-y-4">
                <form className="space-y-4" onSubmit={verifyForm.handleSubmit(submitVerify)} noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="verify-email">Email</Label>
                    <Input
                      id="verify-email"
                      type="email"
                      autoComplete="email"
                      disabled={isPending}
                      {...verifyForm.register("email")}
                    />
                    {verifyForm.formState.errors.email && (
                      <p className="text-sm text-destructive">{verifyForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="verify-code">Código de verificación (6 dígitos)</Label>
                    <Input
                      id="verify-code"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      autoComplete="one-time-code"
                      disabled={isPending}
                      {...verifyForm.register("code")}
                    />
                    {verifyForm.formState.errors.code && (
                      <p className="text-sm text-destructive">{verifyForm.formState.errors.code.message}</p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={isPending}>
                    {isPending ? "Verificando..." : "Verificar email"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
