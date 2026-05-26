"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Package,
  Search,
  Filter,
  RefreshCw,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  PackageCheck,
  ChevronDown,
  ChevronUp,
  ShoppingBag,
  AlertTriangle,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";

type OrderItem = {
  id: string;
  productId: string;
  productName: string;
  productImage: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

type Order = {
  id: string;
  status: OrderStatus;
  total: number;
  currency: string;
  placedAt: string;
  paidAt: string | null;
  cancelledAt: string | null;
  items: OrderItem[];
  shippingAddress: {
    contactName?: string | null;
    phone?: string | null;
    line1: string;
    line2?: string | null;
    city: string;
    state?: string | null;
    postalCode?: string | null;
  } | null;
  payment: {
    provider: string;
    amount: number;
    status: string;
    externalId?: string | null;
  } | null;
};

const STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    ring: string;
  }
> = {
  PENDING: {
    label: "Pendiente",
    icon: Clock,
    color:
      "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
    ring: "ring-amber-300/40",
  },
  PAID: {
    label: "Pagado",
    icon: CheckCircle2,
    color:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
    ring: "ring-emerald-300/40",
  },
  SHIPPED: {
    label: "Enviado",
    icon: Truck,
    color: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
    ring: "ring-blue-300/40",
  },
  DELIVERED: {
    label: "Entregado",
    icon: PackageCheck,
    color:
      "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
    ring: "ring-violet-300/40",
  },
  CANCELLED: {
    label: "Cancelado",
    icon: XCircle,
    color: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
    ring: "ring-rose-300/40",
  },
};

const PAGE_SIZE = 8;
const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "PENDING", label: "Pendientes" },
  { value: "PAID", label: "Pagados" },
  { value: "SHIPPED", label: "Enviados" },
  { value: "DELIVERED", label: "Entregados" },
  { value: "CANCELLED", label: "Cancelados" },
];

const formatCurrency = (value: number, currency = "COP") =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(iso));

function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        meta.color,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}

function StatusTimeline({ status }: { status: OrderStatus }) {
  const steps: OrderStatus[] = ["PENDING", "PAID", "SHIPPED", "DELIVERED"];
  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
        <XCircle className="h-4 w-4" />
        <span>Pedido cancelado</span>
      </div>
    );
  }
  const currentIndex = steps.indexOf(status);
  return (
    <ol
      className="flex items-center gap-2 sm:gap-3"
      aria-label="Progreso del pedido"
    >
      {steps.map((s, i) => {
        const meta = STATUS_META[s];
        const Icon = meta.icon;
        const reached = i <= currentIndex;
        return (
          <li
            key={s}
            className="flex-1 flex items-center gap-2 sm:gap-3 min-w-0"
          >
            <div
              className={cn(
                "h-7 w-7 rounded-full flex items-center justify-center shrink-0 transition-colors",
                reached
                  ? "bg-accent text-accent-foreground"
                  : "bg-muted text-muted-foreground",
              )}
              aria-current={i === currentIndex ? "step" : undefined}
            >
              <Icon className="h-3.5 w-3.5" />
            </div>
            {i < steps.length - 1 && (
              <span
                className={cn(
                  "flex-1 h-0.5 rounded-full transition-colors",
                  reached && i < currentIndex ? "bg-accent" : "bg-muted",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function OrderCard({
  order,
  onCancelled,
  highlight,
}: {
  order: Order;
  onCancelled: (orderId: string) => void;
  highlight?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, startCancel] = useTransition();
  const { addToast } = useToasts();
  const meta = STATUS_META[order.status];
  const shortId = order.id.slice(0, 8).toUpperCase();
  const itemCount = order.items.reduce((acc, i) => acc + i.quantity, 0);
  const canCancel = order.status === "PENDING";

  const handleCancel = () => {
    startCancel(async () => {
      try {
        const res = await fetch(`/api/orders/${order.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "cancel" }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error ?? "No se pudo cancelar");
        }
        addToast({
          type: "success",
          title: "Pedido cancelado",
          message: `Tu pedido #${shortId} fue cancelado correctamente.`,
        });
        onCancelled(order.id);
      } catch (err) {
        addToast({
          type: "error",
          title: "Error al cancelar",
          message: (err as Error).message,
        });
      } finally {
        setConfirmOpen(false);
      }
    });
  };

  return (
    <Card
      className={cn(
        "overflow-hidden transition-all duration-300",
        highlight && `ring-2 ${meta.ring} animate-in fade-in`,
      )}
    >
      <CardContent className="p-0">
        <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 border-b border-border">
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm text-muted-foreground">
                #{shortId}
              </span>
              <StatusBadge status={order.status} />
              {highlight && (
                <span className="inline-flex items-center gap-1 text-xs text-accent">
                  <Radio className="h-3 w-3 animate-pulse" />
                  Actualizado
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {formatDate(order.placedAt)} · {itemCount}{" "}
              {itemCount === 1 ? "artículo" : "artículos"}
            </p>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="text-lg font-bold">
                {formatCurrency(order.total, order.currency)}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls={`order-${order.id}-details`}
            >
              {open ? (
                <>
                  <ChevronUp className="h-4 w-4" />
                  <span className="hidden sm:inline ml-1">Ocultar</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" />
                  <span className="hidden sm:inline ml-1">Detalle</span>
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="px-4 sm:px-6 py-4 bg-muted/30">
          <StatusTimeline status={order.status} />
        </div>

        {open && (
          <div
            id={`order-${order.id}-details`}
            className="p-4 sm:p-6 space-y-6"
          >
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Productos
              </h3>
              <ul className="divide-y divide-border">
                {order.items.map((item) => (
                  <li key={item.id} className="py-3 flex items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 rounded-md overflow-hidden bg-muted">
                      {item.productImage ? (
                        <Image
                          src={item.productImage}
                          alt={item.productName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.productName}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.quantity} ×{" "}
                        {formatCurrency(item.unitPrice, order.currency)}
                      </p>
                    </div>
                    <p className="font-semibold tabular-nums">
                      {formatCurrency(item.subtotal, order.currency)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              {order.shippingAddress && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Envío
                  </h3>
                  <div className="text-sm space-y-0.5">
                    {order.shippingAddress.contactName && (
                      <p className="font-medium">
                        {order.shippingAddress.contactName}
                      </p>
                    )}
                    <p>{order.shippingAddress.line1}</p>
                    {order.shippingAddress.line2 && (
                      <p>{order.shippingAddress.line2}</p>
                    )}
                    <p>
                      {order.shippingAddress.city}
                      {order.shippingAddress.state &&
                        `, ${order.shippingAddress.state}`}
                      {order.shippingAddress.postalCode &&
                        ` ${order.shippingAddress.postalCode}`}
                    </p>
                    {order.shippingAddress.phone && (
                      <p className="text-muted-foreground">
                        Tel. {order.shippingAddress.phone}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {order.payment && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Pago
                  </h3>
                  <div className="text-sm space-y-0.5">
                    <p>
                      Método:{" "}
                      <span className="font-medium">
                        {order.payment.provider}
                      </span>
                    </p>
                    <p>
                      Estado:{" "}
                      <Badge variant="outline">{order.payment.status}</Badge>
                    </p>
                    <p>
                      Monto:{" "}
                      <span className="font-medium">
                        {formatCurrency(order.payment.amount, order.currency)}
                      </span>
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
              {canCancel && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmOpen(true)}
                  disabled={cancelling}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  {cancelling ? "Cancelando..." : "Cancelar pedido"}
                </Button>
              )}
              {order.status === "DELIVERED" && (
                <Button asChild variant="outline" size="sm">
                  <Link href="/contact">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Reportar problema
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" size="sm" className="ml-auto">
                <Link href={`/checkout/confirmation?orderId=${order.id}`}>
                  Ver recibo
                </Link>
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cancelar pedido #{shortId}?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción liberará el inventario reservado y no se podrá
              deshacer. Si ya realizaste un pago, contáctanos para gestionar el
              reembolso.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Volver</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleCancel();
              }}
              disabled={cancelling}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cancelling ? "Cancelando..." : "Sí, cancelar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function OrdersSkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-4">
              <div className="h-4 w-24 bg-muted rounded animate-pulse" />
              <div className="h-6 w-20 bg-muted rounded-full animate-pulse" />
            </div>
            <div className="h-3 w-1/2 bg-muted rounded animate-pulse" />
            <div className="h-2 w-full bg-muted rounded animate-pulse" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function OrdersClient() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const highlightTimerRef = useRef<number | null>(null);
  const { addToast } = useToasts();

  const fetchOrders = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ limit: "100", offset: "0" });
        if (statusFilter !== "all") params.set("status", statusFilter);
        const res = await fetch(`/api/orders?${params.toString()}`, {
          credentials: "include",
          cache: "no-store",
        });
        if (res.status === 401) {
          router.push("/login?next=/account/orders");
          return;
        }
        if (!res.ok) throw new Error("No se pudieron cargar los pedidos");
        const data = await res.json();
        setOrders(data.orders ?? []);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        if (!silent) setLoading(false);
        setRefreshing(false);
        setAuthChecked(true);
      }
    },
    [router, statusFilter],
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Reset page when filter/search changes
  useEffect(() => {
    setPage(0);
  }, [search, statusFilter]);

  // Subscribe to server events: only refetch when something actually changes.
  useAccountEvents(
    useCallback(
      (event) => {
        if (event.type === "order.updated" || event.type === "order.created") {
          setHighlightId(event.type === "order.updated" ? event.orderId : null);
          fetchOrders(true);
          if (event.type === "order.updated") {
            const shortId = event.orderId.slice(0, 8).toUpperCase();
            const status = event.status as OrderStatus;
            const meta = STATUS_META[status];

            // Payment-only failure (order may still be PENDING)
            if (event.paymentStatus === "FAILED" && status !== "CANCELLED") {
              addToast({
                type: "error",
                title: "Pago rechazado",
                message: event.error
                  ? `Pedido #${shortId}: ${event.error}`
                  : `El pago del pedido #${shortId} no pudo procesarse.`,
                actionUrl: "/account/orders",
                actionLabel: "Reintentar",
              });
            } else if (meta) {
              addToast({
                type: status === "CANCELLED" ? "warning" : "success",
                title: `Pedido ${meta.label.toLowerCase()}`,
                message: `Pedido #${shortId} actualizado en tiempo real.`,
                actionUrl: "/account/orders",
                actionLabel: "Ver",
              });
            }
            // Clear highlight after animation
            if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
            highlightTimerRef.current = window.setTimeout(() => setHighlightId(null), 4000);
          }
        }
      },
      [addToast, fetchOrders],
    ),
    authChecked,
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) => {
      if (o.id.toLowerCase().includes(q)) return true;
      return o.items.some((i) => i.productName.toLowerCase().includes(q));
    });
  }, [orders, search]);

  const visible = filtered.slice(0, (page + 1) * PAGE_SIZE);
  const hasMore = visible.length < filtered.length;

  const stats = useMemo(() => {
    const total = orders.length;
    const active = orders.filter(
      (o) =>
        o.status === "PENDING" || o.status === "PAID" || o.status === "SHIPPED",
    ).length;
    const delivered = orders.filter((o) => o.status === "DELIVERED").length;
    const spent = orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((acc, o) => acc + o.total, 0);
    return { total, active, delivered, spent };
  }, [orders]);

  const handleCancelled = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: "CANCELLED" as OrderStatus,
              cancelledAt: new Date().toISOString(),
            }
          : o,
      ),
    );
  }, []);

  const refresh = () => {
    setRefreshing(true);
    fetchOrders(true);
  };

  return (
    <AccountShell
      title="Mis pedidos"
      description="Tus compras, en tiempo real."
      breadcrumb="Pedidos"
    >
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard
          label="Total"
          value={stats.total.toString()}
          icon={ShoppingBag}
        />
        <StatCard
          label="En curso"
          value={stats.active.toString()}
          icon={Truck}
        />
        <StatCard
          label="Entregados"
          value={stats.delivered.toString()}
          icon={PackageCheck}
        />
        <StatCard
          label="Gastado"
          value={formatCurrency(stats.spent)}
          icon={CheckCircle2}
          valueClassName="text-base sm:text-lg"
        />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por número o producto..."
            className="pl-9"
            aria-label="Buscar pedidos"
          />
        </div>
        <div className="flex gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger
              className="w-full sm:w-[180px]"
              aria-label="Filtrar por estado"
            >
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={refresh}
            disabled={refreshing}
            aria-label="Refrescar"
          >
            <RefreshCw
              className={cn("h-4 w-4", refreshing && "animate-spin")}
            />
          </Button>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <OrdersSkeleton />
      ) : error ? (
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
            <p className="text-muted-foreground">{error}</p>
            <Button onClick={refresh}>Reintentar</Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-accent/10 flex items-center justify-center">
              <Package className="h-8 w-8 text-accent" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">
                {orders.length === 0
                  ? "Aún no tienes pedidos"
                  : "Sin resultados"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {orders.length === 0
                  ? "Cuando hagas tu primera compra aparecerá aquí en tiempo real."
                  : "Prueba con otros filtros o términos de búsqueda."}
              </p>
            </div>
            {orders.length === 0 && (
              <Button asChild>
                <Link href="/collections">Explorar colección</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-4">
            {visible.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onCancelled={handleCancelled}
                highlight={highlightId === order.id}
              />
            ))}
          </div>
          {hasMore && (
            <div className="text-center mt-6">
              <Button variant="outline" onClick={() => setPage((p) => p + 1)}>
                Cargar más
              </Button>
            </div>
          )}
        </>
      )}
    </AccountShell>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  valueClassName,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  valueClassName?: string;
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
            className={cn(
              "text-xl font-bold tabular-nums truncate",
              valueClassName,
            )}
          >
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
