"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  User as UserIcon,
  Lock,
  MapPin,
  Mail,
  CheckCircle2,
  Trash2,
  Plus,
  Eye,
  EyeOff,
  Save,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AccountShell } from "@/components/account/account-shell";
import { useAccountEvents } from "@/components/account/use-account-events";
import { useToasts } from "@/contexts/app-context";
import { cn } from "@/lib/utils";

type CurrentUser = {
  id?: string;
  name: string;
  email: string;
  lastLoginAt?: string | null;
};

type Address = {
  id: string;
  label?: string | null;
  contactName?: string | null;
  phone?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postalCode?: string | null;
  countryCode: string;
  createdAt: string;
};

type AddressForm = Omit<Address, "id" | "createdAt">;

const emptyAddress: AddressForm = {
  label: "",
  contactName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  countryCode: "CO",
};

function passwordStrength(pw: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (pw.length >= 12) score++;
  const map = [
    { label: "Muy débil", color: "bg-rose-500" },
    { label: "Débil", color: "bg-rose-500" },
    { label: "Aceptable", color: "bg-amber-500" },
    { label: "Buena", color: "bg-emerald-500" },
    { label: "Fuerte", color: "bg-emerald-500" },
    { label: "Excelente", color: "bg-emerald-600" },
  ];
  const idx = Math.min(score, map.length - 1);
  return { score: idx, ...map[idx] };
}

export function SettingsClient() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);

  const loadUser = useCallback(async () => {
    try {
      const res = await fetch("/api/account/profile", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.status === 401) {
        router.push("/login?next=/account/settings");
        return;
      }
      const data = await res.json();
      if (data?.user) setUser(data.user);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
      setAuthChecked(true);
    }
  }, [router]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // Real-time sync if profile changes from another tab/device
  useAccountEvents(
    useCallback(
      (event) => {
        if (event.type === "profile.updated") {
          loadUser();
        }
      },
      [loadUser],
    ),
    authChecked,
  );

  if (loading) {
    return (
      <AccountShell
        title="Configuración"
        description="Cargando..."
        breadcrumb="Configuración"
      >
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6 space-y-3">
                <div className="h-5 w-1/3 bg-muted rounded animate-pulse" />
                <div className="h-3 w-2/3 bg-muted rounded animate-pulse" />
                <div className="h-10 w-full bg-muted rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      </AccountShell>
    );
  }

  return (
    <AccountShell
      title="Configuración"
      description="Gestiona tu perfil, contraseña y direcciones."
      breadcrumb="Configuración"
    >
      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="grid grid-cols-3 w-full sm:w-auto sm:inline-grid">
          <TabsTrigger value="profile" className="gap-2">
            <UserIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Perfil</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Lock className="h-4 w-4" />
            <span className="hidden sm:inline">Seguridad</span>
          </TabsTrigger>
          <TabsTrigger value="addresses" className="gap-2">
            <MapPin className="h-4 w-4" />
            <span className="hidden sm:inline">Direcciones</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6 mt-2">
          <ProfileSection
            user={user}
            onUpdated={(u) =>
              setUser((prev) => ({ ...(prev ?? ({} as CurrentUser)), ...u }))
            }
          />
        </TabsContent>

        <TabsContent value="security" className="space-y-6 mt-2">
          <SecuritySection />
        </TabsContent>

        <TabsContent value="addresses" className="space-y-6 mt-2">
          <AddressesSection />
        </TabsContent>
      </Tabs>
    </AccountShell>
  );
}

function ProfileSection({
  user,
  onUpdated,
}: {
  user: CurrentUser | null;
  onUpdated: (u: Partial<CurrentUser>) => void;
}) {
  const { addToast } = useToasts();
  const [name, setName] = useState(user?.name ?? "");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setName(user?.name ?? "");
  }, [user?.name]);

  const dirty = name.trim() !== (user?.name ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirty) return;
    startTransition(async () => {
      try {
        const res = await fetch("/api/account/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim() }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error ?? "Error al guardar");
        onUpdated({ name: data.user.name });
        addToast({
          type: "success",
          title: "Perfil actualizado",
          message: "Tus datos se guardaron correctamente.",
        });
      } catch (err) {
        addToast({
          type: "error",
          title: "No se pudo guardar",
          message: (err as Error).message,
        });
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Información personal</CardTitle>
        <CardDescription>
          Actualiza el nombre que mostramos en tus pedidos y comunicaciones.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tu nombre"
                minLength={2}
                maxLength={100}
                required
                autoComplete="name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="email"
                  type="email"
                  value={user?.email ?? ""}
                  disabled
                  className="pl-9"
                  aria-describedby="email-help"
                />
              </div>
              <p id="email-help" className="text-xs text-muted-foreground">
                Para cambiar tu correo, contacta a soporte.
              </p>
            </div>
          </div>

          {user?.lastLoginAt && (
            <div className="rounded-lg bg-muted/40 px-4 py-3 text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-accent" />
              <span className="text-muted-foreground">
                Último acceso:{" "}
                <span className="text-foreground font-medium">
                  {new Intl.DateTimeFormat("es-CO", {
                    dateStyle: "long",
                    timeStyle: "short",
                  }).format(new Date(user.lastLoginAt))}
                </span>
              </span>
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <Button type="submit" disabled={!dirty || pending}>
              {pending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Guardar cambios
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function SecuritySection() {
  const { addToast } = useToasts();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const strength = passwordStrength(next);
  const valid =
    current.length > 0 &&
    next.length >= 8 &&
    /[a-z]/.test(next) &&
    /[A-Z]/.test(next) &&
    /\d/.test(next) &&
    next === confirm &&
    next !== current;

  const reset = () => {
    setCurrent("");
    setNext("");
    setConfirm("");
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!valid) {
      setError(
        "Verifica que las contraseñas cumplan los requisitos y coincidan.",
      );
      return;
    }
    startTransition(async () => {
      try {
        const res = await fetch("/api/account/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword: current, newPassword: next }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok)
          throw new Error(data?.error ?? "Error al cambiar la contraseña");
        addToast({
          type: "success",
          title: "Contraseña actualizada",
          message: "Otras sesiones fueron cerradas por seguridad.",
        });
        reset();
      } catch (err) {
        setError((err as Error).message);
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cambiar contraseña</CardTitle>
        <CardDescription>
          Por seguridad, cerraremos las sesiones activas en otros dispositivos.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
          <div className="space-y-2">
            <Label htmlFor="current">Contraseña actual</Label>
            <div className="relative">
              <Input
                id="current"
                type={showCurrent ? "text" : "password"}
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                aria-label={
                  showCurrent ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              >
                {showCurrent ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="next">Nueva contraseña</Label>
            <div className="relative">
              <Input
                id="next"
                type={showNext ? "text" : "password"}
                value={next}
                onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
                aria-describedby="strength-help"
              />
              <button
                type="button"
                onClick={() => setShowNext((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                aria-label={
                  showNext ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              >
                {showNext ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {next && (
              <div className="space-y-1.5">
                <div className="grid grid-cols-5 gap-1" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={cn(
                        "h-1.5 rounded-full transition-colors",
                        i < strength.score ? strength.color : "bg-muted",
                      )}
                    />
                  ))}
                </div>
                <p id="strength-help" className="text-xs text-muted-foreground">
                  Fuerza: <span className="font-medium">{strength.label}</span>{" "}
                  · 8+ caracteres con mayúsculas, minúsculas y números.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm">Confirmar nueva contraseña</Label>
            <Input
              id="confirm"
              type={showNext ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
            {confirm && next !== confirm && (
              <p className="text-xs text-destructive">
                Las contraseñas no coinciden.
              </p>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md bg-destructive/10 text-destructive p-3 text-sm">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={reset}
              disabled={pending}
            >
              Limpiar
            </Button>
            <Button type="submit" disabled={!valid || pending}>
              {pending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Lock className="h-4 w-4 mr-2" />
              )}
              Actualizar contraseña
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function AddressesSection() {
  const { addToast } = useToasts();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [form, setForm] = useState<AddressForm>(emptyAddress);
  const [saving, startSave] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState<Address | null>(null);
  const [deleting, startDelete] = useTransition();

  const fetchAddresses = useCallback(async () => {
    try {
      const res = await fetch("/api/account/addresses", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) throw new Error("No se pudieron cargar las direcciones");
      const data = await res.json();
      setAddresses(data.addresses ?? []);
    } catch (err) {
      addToast({
        type: "error",
        title: "Error",
        message: (err as Error).message,
      });
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyAddress);
    setEditorOpen(true);
  };

  const openEdit = (addr: Address) => {
    setEditing(addr);
    setForm({
      label: addr.label ?? "",
      contactName: addr.contactName ?? "",
      phone: addr.phone ?? "",
      line1: addr.line1,
      line2: addr.line2 ?? "",
      city: addr.city,
      state: addr.state ?? "",
      postalCode: addr.postalCode ?? "",
      countryCode: addr.countryCode || "CO",
    });
    setEditorOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startSave(async () => {
      try {
        const payload: Record<string, unknown> = {
          label: form.label?.trim() || undefined,
          contactName: form.contactName?.trim() || undefined,
          phone: form.phone?.trim() || undefined,
          line1: form.line1.trim(),
          line2: form.line2?.trim() || undefined,
          city: form.city.trim(),
          state: form.state?.trim() || undefined,
          postalCode: form.postalCode?.trim() || undefined,
          countryCode: (form.countryCode || "CO").toUpperCase().slice(0, 2),
        };
        const res = await fetch(
          editing
            ? `/api/account/addresses/${editing.id}`
            : "/api/account/addresses",
          {
            method: editing ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok)
          throw new Error(data?.error ?? "Error al guardar la dirección");
        addToast({
          type: "success",
          title: editing ? "Dirección actualizada" : "Dirección creada",
        });
        setEditorOpen(false);
        fetchAddresses();
      } catch (err) {
        addToast({
          type: "error",
          title: "Error",
          message: (err as Error).message,
        });
      }
    });
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    const id = confirmDelete.id;
    startDelete(async () => {
      try {
        const res = await fetch(`/api/account/addresses/${id}`, {
          method: "DELETE",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error ?? "Error al eliminar");
        addToast({
          type: "success",
          title: data.detached
            ? "Dirección desvinculada"
            : "Dirección eliminada",
          message: data.detached
            ? "La dirección está asociada a pedidos previos y se conservó como histórico."
            : undefined,
        });
        setConfirmDelete(null);
        setAddresses((prev) => prev.filter((a) => a.id !== id));
      } catch (err) {
        addToast({
          type: "error",
          title: "Error",
          message: (err as Error).message,
        });
      }
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>Direcciones de envío</CardTitle>
          <CardDescription>
            Guarda direcciones para un checkout más rápido.
          </CardDescription>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Nueva
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />
            ))}
          </div>
        ) : addresses.length === 0 ? (
          <div className="text-center py-10 space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-accent/10 flex items-center justify-center">
              <MapPin className="h-6 w-6 text-accent" />
            </div>
            <p className="text-sm text-muted-foreground">
              Aún no tienes direcciones guardadas.
            </p>
            <Button onClick={openCreate} variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Agregar dirección
            </Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {addresses.map((addr) => (
              <li
                key={addr.id}
                className="rounded-lg border border-border p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 hover:border-accent/40 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {addr.label && (
                      <Badge variant="secondary">{addr.label}</Badge>
                    )}
                    <span className="text-sm font-medium">
                      {addr.contactName ?? "Destinatario"}
                    </span>
                  </div>
                  <p className="text-sm">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ""}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {addr.city}
                    {addr.state ? `, ${addr.state}` : ""}
                    {addr.postalCode ? ` · ${addr.postalCode}` : ""} ·{" "}
                    {addr.countryCode}
                  </p>
                  {addr.phone && (
                    <p className="text-xs text-muted-foreground">
                      Tel. {addr.phone}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(addr)}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(addr)}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    aria-label={`Eliminar dirección ${addr.label ?? addr.line1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Editar dirección" : "Nueva dirección"}
            </DialogTitle>
            <DialogDescription>
              Usaremos esta información para tus envíos. Asegúrate de que sea
              correcta.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="label">Etiqueta</Label>
                <Input
                  id="label"
                  placeholder="Casa, Oficina..."
                  value={form.label ?? ""}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  maxLength={50}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactName">Destinatario</Label>
                <Input
                  id="contactName"
                  placeholder="Nombre completo"
                  value={form.contactName ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, contactName: e.target.value })
                  }
                  autoComplete="name"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="line1">Dirección</Label>
              <Input
                id="line1"
                placeholder="Calle, número, barrio"
                value={form.line1}
                onChange={(e) => setForm({ ...form, line1: e.target.value })}
                required
                minLength={5}
                autoComplete="address-line1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="line2">Detalle adicional (opcional)</Label>
              <Input
                id="line2"
                placeholder="Apartamento, torre, referencia"
                value={form.line2 ?? ""}
                onChange={(e) => setForm({ ...form, line2: e.target.value })}
                autoComplete="address-line2"
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-2 sm:col-span-1">
                <Label htmlFor="city">Ciudad</Label>
                <Input
                  id="city"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  required
                  minLength={2}
                  autoComplete="address-level2"
                />
              </div>
              <div className="space-y-2 sm:col-span-1">
                <Label htmlFor="state">Departamento</Label>
                <Input
                  id="state"
                  value={form.state ?? ""}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  autoComplete="address-level1"
                />
              </div>
              <div className="space-y-2 sm:col-span-1">
                <Label htmlFor="postalCode">Código postal</Label>
                <Input
                  id="postalCode"
                  value={form.postalCode ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, postalCode: e.target.value })
                  }
                  autoComplete="postal-code"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="phone">Teléfono</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={form.phone ?? ""}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  autoComplete="tel"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="countryCode">País (ISO)</Label>
                <Input
                  id="countryCode"
                  value={form.countryCode}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      countryCode: e.target.value.toUpperCase().slice(0, 2),
                    })
                  }
                  maxLength={2}
                  required
                  autoComplete="country"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditorOpen(false)}
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Guardar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!confirmDelete}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar dirección?</AlertDialogTitle>
            <AlertDialogDescription>
              Si esta dirección está asociada a pedidos pasados, se conservará
              como histórico y solo se desvinculará de tu perfil.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
