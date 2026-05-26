"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Heart,
  Package,
  Settings,
  Mail,
  CalendarClock,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { AccountShell } from "@/components/account/account-shell";
import { useAccountEvents } from "@/components/account/use-account-events";

type CurrentUser = {
  email: string;
  name: string;
  lastLoginAt?: string | null;
};

type OrderSummary = {
  total: number;
  active: number;
  delivered: number;
};

function formatDate(value?: string | null) {
  if (!value) return "No disponible";
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);

export function AccountOverview() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [summary, setSummary] = useState<OrderSummary>({
    total: 0,
    active: 0,
    delivered: 0,
  });
  const [spent, setSpent] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      router.push("/login?next=/account");
      return;
    }
    if (session?.user) {
      setUser({
        email: session.user.email ?? "",
        name: session.user.name ?? "",
        lastLoginAt: null,
      });
    }
  }, [session, sessionStatus, router]);

  const loadAll = useCallback(async () => {
    try {
      const ordersRes = await fetch("/api/orders?limit=100", {
        cache: "no-store",
        credentials: "include",
      });

      if (ordersRes.status === 401) {
        router.push("/login?next=/account");
        return;
      }

      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        type O = { status: string; total: number };
        const orders: O[] = ordersData.orders ?? [];
        const active = orders.filter((o) =>
          ["PENDING", "PAID", "SHIPPED"].includes(o.status),
        ).length;
        const delivered = orders.filter((o) => o.status === "DELIVERED").length;
        const totalSpent = orders
          .filter((o) => o.status !== "CANCELLED")
          .reduce((acc, o) => acc + Number(o.total ?? 0), 0);
        setSummary({ total: orders.length, active, delivered });
        setSpent(totalSpent);
      }
    } catch {
      /* ignore */
    } finally {
      setLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Refresca métricas en cuanto el servidor empuja un cambio
  useAccountEvents(
    useCallback(
      (event) => {
        if (event.type === "order.updated" || event.type === "order.created") {
          loadAll();
        }
      },
      [loadAll],
    ),
    loaded,
  );

  return (
    <AccountShell
      title={user ? `Hola, ${user.name.split(" ")[0]}` : "Mi cuenta"}
      description="Resumen de tu actividad en ShopyJay."
      breadcrumb="Mi cuenta"
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Información personal</CardTitle>
            <CardDescription>
              Mantén tus datos al día para una mejor experiencia.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-6">
            <InfoRow icon={Mail} label="Email" value={user?.email ?? "—"} />
            <InfoRow
              icon={CalendarClock}
              label="Último acceso"
              value={formatDate(user?.lastLoginAt)}
            />
            <div className="sm:col-span-2 flex flex-wrap gap-2 pt-2">
              <Button asChild>
                <Link href="/account/settings">
                  <Settings className="h-4 w-4 mr-2" />
                  Editar perfil
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/account/orders">
                  <Package className="h-4 w-4 mr-2" />
                  Ver mis pedidos
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <SummaryCard
            label="Pedidos"
            value={summary.total.toString()}
            icon={ShoppingBag}
          />
          <SummaryCard
            label="En curso"
            value={summary.active.toString()}
            icon={Package}
          />
          <SummaryCard
            label="Entregados"
            value={summary.delivered.toString()}
            icon={Package}
          />
          <SummaryCard
            label="Gastado"
            value={formatCurrency(spent)}
            icon={ShoppingBag}
            small
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <ActionCard
            href="/account/orders"
            title="Mis pedidos"
            description="Sigue el estado de tus compras en tiempo real."
            icon={Package}
          />
          <ActionCard
            href="/wishlist"
            title="Lista de deseos"
            description="Tus gorras favoritas, listas para volver."
            icon={Heart}
          />
        </div>
      </div>
    </AccountShell>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="h-9 w-9 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
        <Icon className="h-4 w-4 text-accent" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground uppercase tracking-wide">
          {label}
        </p>
        <p className="font-medium truncate">{value}</p>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  small,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  small?: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
          <Icon className="h-5 w-5 text-accent" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p
            className={
              small
                ? "text-base font-bold tabular-nums truncate"
                : "text-xl font-bold tabular-nums"
            }
          >
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function ActionCard({
  href,
  title,
  description,
  icon: Icon,
}: {
  href: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Link
      href={href}
      className="group block rounded-lg border border-border p-5 hover:border-accent/40 hover:bg-accent/5 transition-colors"
    >
      <div className="flex items-start gap-4">
        <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/20 transition-colors">
          <Icon className="h-5 w-5 text-accent" />
        </div>
        <div className="flex-1">
          <p className="font-semibold flex items-center gap-2">
            {title}
            <ArrowRight className="h-4 w-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
          </p>
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        </div>
      </div>
    </Link>
  );
}
