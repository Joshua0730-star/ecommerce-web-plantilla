"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Home } from "lucide-react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";

const loginSchema = z.object({
  email: z
    .string({ required_error: "El email es obligatorio" })
    .trim()
    .email("Email inválido")
    .toLowerCase(),
  password: z
    .string({ required_error: "La contraseña es obligatoria" })
    .min(8, "Mínimo 8 caracteres"),
});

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
});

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
});

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;
type VerifyForm = z.infer<typeof verifySchema>;

function getSafeNextPath(nextParam: string | null) {
  if (!nextParam) return "/account";
  if (!nextParam.startsWith("/") || nextParam.startsWith("//"))
    return "/account";
  return nextParam;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "register" ? "register" : "login";
  const [activeTab, setActiveTab] = useState<"login" | "register" | "verify">(
    initialTab,
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string>("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const redirectPath = getSafeNextPath(searchParams.get("next"));

  const showVerifyTab = pendingEmail !== "";

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const verifyForm = useForm<VerifyForm>({
    resolver: zodResolver(verifySchema),
    defaultValues: { email: "", code: "" },
  });

  const verifyEmailPrefill = useMemo(
    () => pendingEmail || registerForm.getValues("email"),
    [pendingEmail, registerForm],
  );

  useEffect(() => {
    if (verifyEmailPrefill) {
      verifyForm.setValue("email", verifyEmailPrefill);
    }
  }, [verifyEmailPrefill, verifyForm]);

  const clearBanners = () => {
    setError(null);
    setSuccess(null);
  };

  const submitLogin = (values: LoginForm) => {
    clearBanners();

    startTransition(async () => {
      const res = await signIn("credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      });

      if (!res || res.error) {
        if (
          res?.error === "EMAIL_NOT_VERIFIED" ||
          /verifi/i.test(res?.error ?? "")
        ) {
          setPendingEmail(values.email);
          verifyForm.setValue("email", values.email);
          setActiveTab("verify");
          setError(
            "Tu correo no está verificado. Ingresa el código de verificación.",
          );
          return;
        }
        setError("Credenciales inválidas");
        return;
      }

      if (redirectPath === "/account" || redirectPath === "/") {
        router.push(redirectPath);
      } else {
        router.push(
          `/transition?redirect=${encodeURIComponent(redirectPath)}&success=true`,
        );
      }
      router.refresh();
    });
  };

  const submitGoogle = () => {
    clearBanners();
    void signIn("google", { callbackUrl: redirectPath });
  };

  const submitRegister = (values: RegisterForm) => {
    clearBanners();

    startTransition(async () => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? "No se pudo crear la cuenta");
        return;
      }

      setPendingEmail(values.email);
      verifyForm.setValue("email", values.email);
      if (data.devCode) {
        setDevCode(String(data.devCode));
      }

      setActiveTab("verify");
      setSuccess(
        "Cuenta creada. Verifica tu correo con el código para activar el acceso.",
      );
    });
  };

  const submitVerify = (values: VerifyForm) => {
    clearBanners();

    startTransition(async () => {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? "No se pudo verificar el correo");
        return;
      }

      setSuccess("Correo verificado. Inicia sesión con tu contraseña abajo.");
      setActiveTab("login");
      loginForm.setValue("email", values.email);
    });
  };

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
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Acceso seguro
          </p>
          <h1 className="text-4xl font-bold leading-tight">
            Ingresa o crea tu cuenta
            <span className="block text-accent font-serif italic">
              para comprar sin fricción
            </span>
          </h1>
          <p className="text-muted-foreground max-w-xl">
            Nos aseguramos de mantener una autenticación protegida y robusta
            para tu confiabilidad. Tus datos son muy importantes.
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• Datos encriptados y seguros</li>
            <li>• Rate limiting y validaciones de seguridad</li>
          </ul>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Bienvenido de vuelta</CardTitle>
            <CardDescription>
              Inicia sesión, crea tu cuenta y verifica tu email.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs
              value={activeTab}
              onValueChange={(value) => setActiveTab(value as typeof activeTab)}
            >
              <TabsList
                className={
                  showVerifyTab ? "grid grid-cols-3" : "grid grid-cols-2"
                }
              >
                <TabsTrigger value="login">Iniciar sesión</TabsTrigger>
                <TabsTrigger value="register">Crear cuenta</TabsTrigger>
                {showVerifyTab && (
                  <TabsTrigger value="verify">Verificar</TabsTrigger>
                )}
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
                    Código de verificación (solo dev):{" "}
                    <strong>{devCode}</strong>
                  </AlertDescription>
                </Alert>
              )}

              <TabsContent value="login" className="mt-6 space-y-4">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={isPending}
                  onClick={submitGoogle}
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continuar con Google
                </Button>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                      o con email
                    </span>
                  </div>
                </div>
                <form
                  className="space-y-4"
                  onSubmit={loginForm.handleSubmit(submitLogin)}
                  noValidate
                >
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      disabled={isPending}
                      {...loginForm.register("email")}
                    />
                    {loginForm.formState.errors.email && (
                      <p className="text-sm text-destructive">
                        {loginForm.formState.errors.email.message}
                      </p>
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
                      <p className="text-sm text-destructive">
                        {loginForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={isPending}>
                    {isPending ? "Ingresando..." : "Ingresar"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register" className="mt-6 space-y-4">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={isPending}
                  onClick={submitGoogle}
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Crear cuenta con Google
                </Button>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                      o con email
                    </span>
                  </div>
                </div>
                <form
                  className="space-y-4"
                  onSubmit={registerForm.handleSubmit(submitRegister)}
                  noValidate
                >
                  <div className="space-y-2">
                    <Label htmlFor="reg-name">Nombre completo</Label>
                    <Input
                      id="reg-name"
                      autoComplete="name"
                      disabled={isPending}
                      {...registerForm.register("name")}
                    />
                    {registerForm.formState.errors.name && (
                      <p className="text-sm text-destructive">
                        {registerForm.formState.errors.name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      disabled={isPending}
                      {...registerForm.register("email")}
                    />
                    {registerForm.formState.errors.email && (
                      <p className="text-sm text-destructive">
                        {registerForm.formState.errors.email.message}
                      </p>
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
                      <p className="text-sm text-destructive">
                        {registerForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={isPending}>
                    {isPending ? "Creando cuenta..." : "Crear cuenta"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="verify" className="mt-6 space-y-4">
                <form
                  className="space-y-4"
                  onSubmit={verifyForm.handleSubmit(submitVerify)}
                  noValidate
                >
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
                      <p className="text-sm text-destructive">
                        {verifyForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="verify-code">
                      Código de verificación (6 dígitos)
                    </Label>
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
                      <p className="text-sm text-destructive">
                        {verifyForm.formState.errors.code.message}
                      </p>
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
  );
}
