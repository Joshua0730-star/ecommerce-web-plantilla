"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { signOut } from "next-auth/react";
import {
  User,
  Heart,
  Settings,
  LogOut,
  Home,
  Package,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  match?: (pathname: string) => boolean;
};

const NAV: NavItem[] = [
  {
    href: "/account",
    label: "Perfil",
    icon: User,
    match: (p) => p === "/account",
  },
  { href: "/account/orders", label: "Mis pedidos", icon: Package },
  { href: "/wishlist", label: "Lista de deseos", icon: Heart },
  { href: "/account/settings", label: "Configuración", icon: Settings },
];

export function AccountShell({
  title,
  description,
  breadcrumb,
  children,
}: {
  title: string;
  description?: string;
  breadcrumb: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const handleLogout = () => {
    startTransition(async () => {
      await signOut({ redirect: false });
      router.push("/login");
      router.refresh();
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 sm:py-12">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-sm mb-6 flex-wrap"
        >
          <Button variant="ghost" size="sm" asChild className="gap-2">
            <Link href="/">
              <Home className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Inicio</span>
            </Link>
          </Button>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
          <Link
            href="/account"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Mi cuenta
          </Link>
          {breadcrumb !== "Mi cuenta" && (
            <>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
              <span className="text-foreground font-medium">{breadcrumb}</span>
            </>
          )}
        </nav>

        <header className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-2">
            {title.split(" ").map((word, i, arr) =>
              i === arr.length - 1 ? (
                <span key={i} className="font-serif italic text-accent">
                  {word}
                </span>
              ) : (
                <span key={i}>{word} </span>
              ),
            )}
          </h1>
          {description && (
            <p className="text-muted-foreground">{description}</p>
          )}
        </header>

        <div className="grid lg:grid-cols-[260px_1fr] gap-6 lg:gap-8">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card className="overflow-hidden">
              <CardContent className="p-2 sm:p-3">
                <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1">
                  {NAV.map((item) => {
                    const isActive = item.match
                      ? item.match(pathname)
                      : pathname === item.href ||
                        pathname.startsWith(item.href + "/");
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={cn(
                            "flex flex-col sm:flex-row items-center gap-1 sm:gap-3 px-3 py-3 rounded-lg text-sm transition-colors text-center sm:text-left",
                            isActive
                              ? "bg-accent/15 text-accent font-medium"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted",
                          )}
                          aria-current={isActive ? "page" : undefined}
                        >
                          <Icon className="h-5 w-5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                  <li className="hidden lg:block pt-2 mt-2 border-t border-border">
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={pending}
                      className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-colors disabled:opacity-60"
                    >
                      <LogOut className="h-5 w-5 shrink-0" />
                      <span>{pending ? "Cerrando..." : "Cerrar sesión"}</span>
                    </button>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Button
              variant="ghost"
              className="lg:hidden mt-3 w-full justify-start gap-3 text-muted-foreground hover:text-destructive"
              onClick={handleLogout}
              disabled={pending}
            >
              <LogOut className="h-4 w-4" />
              {pending ? "Cerrando..." : "Cerrar sesión"}
            </Button>
          </aside>

          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
