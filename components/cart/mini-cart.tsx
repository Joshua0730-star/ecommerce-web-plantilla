"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { X, ShoppingBag, ArrowRight, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getSupabaseImageUrl } from "@/lib/image-utils";

interface MiniCartItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
}

interface MiniCartProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: MiniCartItem | null;
}

export function MiniCart({ open, onOpenChange, item }: MiniCartProps) {
  const router = useRouter();
  const { status: sessionStatus } = useSession();
  const [isExiting, setIsExiting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setIsExiting(false);
    }
  }, [open]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onOpenChange(false);
      setIsExiting(false);
    }, 200);
  };

  const handleContinue = () => {
    handleClose();
  };

  const handleViewCart = () => {
    handleClose();
    router.push("/cart");
  };

  const handleCheckout = async () => {
    setIsLoading(true);
    try {
      if (sessionStatus !== "authenticated") {
        handleClose();
        router.push("/login?next=/checkout");
        return;
      }
      handleClose();
      router.push("/checkout");
    } finally {
      setIsLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price);
  };

  if (!item) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:w-[400px] flex flex-col p-0"
      >
        <SheetHeader className="p-4 border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
              <Check className="h-5 w-5 text-green-600" />
            </div>
            <span>Producto agregado</span>
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="flex gap-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
              <Image
                src={getSupabaseImageUrl(item.image)}
                alt={item.name}
                fill
                sizes="80px"
                quality={60}
                className="object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-foreground line-clamp-2">
                {item.name}
              </h4>
              <p className="text-sm text-muted-foreground mt-1">
                {item.selectedColor !== "default" &&
                  `Color: ${item.selectedColor}`}
                {item.selectedColor !== "default" &&
                  item.selectedSize !== "default" &&
                  " • "}
                {item.selectedSize !== "default" &&
                  `Talla: ${item.selectedSize}`}
              </p>
              <p className="text-sm text-muted-foreground">
                Cantidad: {item.quantity}
              </p>
              <p className="font-bold mt-1">
                {formatPrice(item.price * item.quantity)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-border space-y-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button
            className="w-full"
            size="lg"
            onClick={handleCheckout}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>Pagar ahora</span>
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleViewCart}
            >
              Ver carrito
            </Button>
            <Button variant="ghost" className="flex-1" onClick={handleContinue}>
              Seguir comprando
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function useMiniCart() {
  const [isOpen, setIsOpen] = useState(false);
  const [lastItem, setLastItem] = useState<MiniCartItem | null>(null);

  const openWithItem = (item: MiniCartItem) => {
    setLastItem(item);
    setIsOpen(true);
  };

  return {
    isOpen,
    setIsOpen,
    lastItem,
    openWithItem,
  };
}
