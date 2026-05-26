"use client";

import { useState, useEffect } from "react";
import { Heart, User, Truck, Package } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { SearchBar } from "./search-bar";
import { NavigationMenu } from "./navigation-menu";
import { MobileMenu } from "./mobile-menu";
import { CartButton } from "./cart-button";
import { MobileSearch } from "./mobile-search";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface CollectionItem {
  title: string;
  href: string;
  description: string;
}

export function HeaderClient() {
  const [categories, setCategories] = useState<CollectionItem[]>([]);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const items = data.map((c: any) => ({
            title: c.name,
            href: `/collections?category=${encodeURIComponent(c.name)}`,
            description: c.description || `${c.name} para cualquier ocasión`,
          }));
          setCategories(items);
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    }

    fetchCategories();
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="bg-primary text-primary-foreground">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center py-2 text-sm">
            <span className="flex items-center gap-2 text-center">
              <Truck className="h-4 w-4" />
              <span>Envio gratis en compras superiores a $50.000</span>
              <span className="mx-1">|</span>
              <Package className="h-4 w-4" />
              <span>Entrega en 24-48h</span>
            </span>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-4">
            <MobileMenu collections={categories} />
            <Logo />
          </div>

          <NavigationMenu collections={categories} />

          <div className="hidden md:flex flex-1 max-w-md mx-8">
            <SearchBar />
          </div>

          <div className="flex items-center space-x-2">
            <MobileSearch />

            <Button variant="ghost" size="sm" asChild>
              <Link href="/wishlist">
                <Heart className="h-5 w-5" />
                <span className="sr-only">Lista de deseos</span>
              </Link>
            </Button>

            <Button variant="ghost" size="sm" asChild>
              <Link href="/account">
                <User className="h-5 w-5" />
                <span className="sr-only">Mi cuenta</span>
              </Link>
            </Button>

            <CartButton />
          </div>
        </div>
      </div>
    </header>
  );
}
