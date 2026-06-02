"use client";

import { useState } from "react";
import Image from "next/image";
import { Minus, Plus, X, Heart, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { formatPriceCOP, calculateDiscountPercentage } from "@/lib/utils/price";
import { getSupabaseImageUrl } from "@/lib/image-utils";
import { getColorHex } from "@/lib/product-colors";
import type { CartItemData } from "@/lib/cart/redis";
import { removeFromCart as removeFromCartService } from "@/app/actions/cart";
import { useWishlist } from "@/contexts/app-context";
import { cn } from "@/lib/utils";

interface VariantOption {
  color: string;
  size: string;
  stock: number;
}

interface CartItemProps {
  item: CartItemData;
  onUpdateQuantity: (
    productId: string,
    color: string,
    size: string,
    quantity: number,
  ) => void;
  onRemove: (id: string) => void;
  availableVariants?: VariantOption[];
  onChangeVariant?: (toColor: string, toSize: string) => void;
}

export function CartItemComponent({
  item,
  onUpdateQuantity,
  onRemove,
  availableVariants = [],
  onChangeVariant,
}: CartItemProps) {
  const colorOptions = Array.from(
    new Set(availableVariants.map((v) => v.color)),
  );
  const sizeOptions = Array.from(
    new Set(
      availableVariants
        .filter((v) => v.color === item.selectedColor)
        .map((v) => v.size),
    ),
  );

  const isColorAvailableForSize = (color: string) =>
    availableVariants.some(
      (v) => v.color === color && v.size === item.selectedSize && v.stock > 0,
    );

  const stockForSize = (size: string) =>
    availableVariants.find(
      (v) => v.color === item.selectedColor && v.size === size,
    )?.stock ?? 0;
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const discount = item.originalPrice
    ? calculateDiscountPercentage(item.originalPrice, item.price)
    : 0;
  const { isInWishlist, toggleWishlist } = useWishlist();
  const wishlisted = isInWishlist(item.productId);

  const handleRemoveClick = () => {
    setShowConfirmDialog(true);
  };

  const handleConfirmRemove = async () => {
    try {
      await removeFromCartService(
        item.productId,
        item.selectedColor ?? "",
        item.selectedSize ?? "",
      );
    } catch (error) {
      console.error("Error removing from Redis:", error);
    }
    onRemove(item.productId);
    setShowConfirmDialog(false);
  };

  const handleToggleWishlist = () => {
    toggleWishlist({
      id: item.productId,
      slug: item.productId,
      name: item.name,
      price: item.price,
      originalPrice: item.originalPrice,
      image: item.image,
      rating: 0,
      reviews: 0,
      description: "",
      category: "",
      features: [],
      images: [],
      colors: [],
      sizes: [],
    });
  };

  return (
    <>
      <article className="flex gap-4 p-4 border border-border rounded-lg bg-card">
        <div className="flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden bg-muted relative">
          <Image
            src={getSupabaseImageUrl(item.image)}
            alt={item.name}
            fill
            sizes="96px"
            quality={75}
            className="object-cover"
          />
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-medium text-foreground line-clamp-2">
                {item.name}
              </h3>
              {onChangeVariant &&
              availableVariants.length > 0 &&
              (colorOptions.length > 1 || sizeOptions.length > 1) ? (
                <div className="mt-3 space-y-3">
                  {colorOptions.length > 1 && (
                    <div className="space-y-1.5">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Color
                        </span>
                        <span className="text-xs text-foreground">
                          {item.selectedColor}
                        </span>
                      </div>
                      <div
                        className="flex flex-wrap gap-2"
                        role="radiogroup"
                        aria-label="Cambiar color"
                      >
                        {colorOptions.map((c) => {
                          const isSelected = c === item.selectedColor;
                          const available = isColorAvailableForSize(c);
                          const disabled = !available && !isSelected;
                          return (
                            <button
                              key={c}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              aria-label={`Color ${c}${disabled ? " (sin stock)" : ""}`}
                              title={
                                disabled
                                  ? `${c} (sin stock para esta talla)`
                                  : c
                              }
                              disabled={disabled}
                              onClick={() => {
                                if (isSelected) return;
                                const stillValid = availableVariants.some(
                                  (v) =>
                                    v.color === c &&
                                    v.size === item.selectedSize &&
                                    v.stock >= item.quantity,
                                );
                                const fallbackSize: string =
                                  availableVariants.find(
                                    (v) =>
                                      v.color === c && v.stock >= item.quantity,
                                  )?.size ??
                                  item.selectedSize ??
                                  "";
                                onChangeVariant(
                                  c,
                                  stillValid
                                    ? (item.selectedSize ?? "")
                                    : fallbackSize,
                                );
                              }}
                              className={cn(
                                "relative h-7 w-7 rounded-full border-2 transition-all",
                                isSelected
                                  ? "border-accent ring-2 ring-accent/30 scale-110"
                                  : "border-border hover:border-accent/60",
                                disabled && "opacity-40 cursor-not-allowed",
                              )}
                              style={{ backgroundColor: getColorHex(c) }}
                            >
                              {isSelected && (
                                <Check className="absolute inset-0 m-auto h-3.5 w-3.5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]" />
                              )}
                              {disabled && (
                                <span className="absolute inset-0 flex items-center justify-center">
                                  <span className="w-5 h-px bg-muted-foreground rotate-45" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {sizeOptions.length > 1 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Talla
                      </span>
                      <Select
                        value={item.selectedSize ?? ""}
                        onValueChange={(value) => {
                          if (value !== item.selectedSize) {
                            onChangeVariant(item.selectedColor ?? "", value);
                          }
                        }}
                      >
                        <SelectTrigger
                          className="h-9 w-full max-w-[180px] bg-background"
                          aria-label="Cambiar talla"
                        >
                          <SelectValue placeholder="Selecciona una talla" />
                        </SelectTrigger>
                        <SelectContent>
                          {sizeOptions.map((s) => {
                            const stock = stockForSize(s);
                            const isSelected = s === item.selectedSize;
                            const disabled =
                              !isSelected && stock < item.quantity;
                            return (
                              <SelectItem
                                key={s}
                                value={s}
                                disabled={disabled}
                                className="text-sm"
                              >
                                <span className="inline-flex items-center justify-between gap-3 w-full">
                                  <span className="font-medium">Talla {s}</span>
                                  <span
                                    className={cn(
                                      "text-xs tabular-nums",
                                      disabled
                                        ? "text-destructive"
                                        : "text-muted-foreground",
                                    )}
                                  >
                                    {disabled ? "Sin stock" : `${stock} disp.`}
                                  </span>
                                </span>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-border"
                      style={{
                        backgroundColor: getColorHex(item.selectedColor ?? ""),
                      }}
                      aria-hidden
                    />
                    {item.selectedColor}
                  </span>
                  <span aria-hidden>•</span>
                  <span>Talla {item.selectedSize}</span>
                </div>
              )}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRemoveClick}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
              aria-label="Remove item"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-bold text-foreground">
              {formatPriceCOP(item.price)}
            </span>
            {item.originalPrice && item.originalPrice > item.price && (
              <>
                <span className="text-sm text-muted-foreground line-through">
                  {formatPriceCOP(item.originalPrice)}
                </span>
                <Badge variant="secondary" className="text-xs">
                  -{discount}%
                </Badge>
              </>
            )}
          </div>

          <div className="flex items-center justify-between">
            <QuantityControls
              quantity={item.quantity}
              maxQuantity={item.stock}
              onDecrease={() =>
                onUpdateQuantity(
                  item.productId,
                  item.selectedColor ?? "",
                  item.selectedSize ?? "",
                  item.quantity - 1,
                )
              }
              onIncrease={() =>
                onUpdateQuantity(
                  item.productId,
                  item.selectedColor ?? "",
                  item.selectedSize ?? "",
                  item.quantity + 1,
                )
              }
            />

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleToggleWishlist}
              className={cn(
                "transition-colors",
                wishlisted
                  ? "text-red-500 hover:text-red-600"
                  : "text-muted-foreground hover:text-accent",
              )}
            >
              <Heart
                className={cn("h-4 w-4 mr-1", wishlisted && "fill-current")}
              />
              {wishlisted ? "En favoritos" : "Favoritos"}
            </Button>
          </div>

          <div className="text-right">
            <span className="text-sm text-muted-foreground">Subtotal: </span>
            <span className="font-bold">
              {formatPriceCOP(item.price * item.quantity)}
            </span>
          </div>
        </div>
      </article>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar producto</AlertDialogTitle>
            <AlertDialogDescription>
              Quieres eliminar "{item.name}" del carrito? Esta accion no se
              puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmRemove}
              className="bg-destructive hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

interface QuantityControlsProps {
  quantity: number;
  maxQuantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
}

function QuantityControls({
  quantity,
  maxQuantity,
  onDecrease,
  onIncrease,
}: QuantityControlsProps) {
  const canDecrease = quantity > 1;
  const canIncrease = quantity < maxQuantity;

  return (
    <div className="flex items-center gap-2">
      <div
        className="flex items-center border border-border rounded-lg"
        role="group"
        aria-label="Quantity selector"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDecrease}
          disabled={!canDecrease}
          className="h-8 w-8 p-0"
          aria-label="Decrease quantity"
        >
          <Minus className="h-3 w-3" />
        </Button>
        <span
          className="w-8 text-center text-sm font-medium"
          aria-live="polite"
        >
          {quantity}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onIncrease}
          disabled={!canIncrease}
          className="h-8 w-8 p-0"
          aria-label="Increase quantity"
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>
      <span className="text-xs text-muted-foreground">
        Stock: {maxQuantity}
      </span>
    </div>
  );
}
