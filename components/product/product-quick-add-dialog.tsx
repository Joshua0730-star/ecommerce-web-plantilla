"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { addToCart } from "@/app/actions/cart";
import { useCart } from "@/contexts/app-context";
import { toastSuccess, toastError } from "@/components/notifications/toast";
import {
  formatPriceCOP,
  calculateSubtotal,
  calculateDiscountPercentage,
} from "@/lib/utils/price";
import { getSupabaseImageUrl } from "@/lib/image-utils";
import { getMainImageUrl } from "@/lib/utils/image";
import type { ProductBasic } from "@/types";

interface ProductOptionSelectorProps {
  options: { id: string; name: string; available: boolean }[];
  selected: string;
  onSelect: (id: string) => void;
  label: string;
}

function ProductOptionSelector({
  options,
  selected,
  onSelect,
  label,
}: ProductOptionSelectorProps) {
  if (options.length === 0) return null;

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => option.available && onSelect(option.id)}
            disabled={!option.available}
            className={`px-3 py-1.5 rounded-lg border text-sm transition-all ${
              selected === option.id
                ? "border-accent bg-accent text-accent-foreground"
                : option.available
                  ? "border-border hover:border-accent"
                  : "border-border opacity-50 cursor-not-allowed line-through"
            }`}
          >
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}

interface QuantitySelectorProps {
  quantity: number;
  maxQuantity: number;
  price: number;
  onQuantityChange: (quantity: number) => void;
}

function QuantitySelector({
  quantity,
  maxQuantity,
  price,
  onQuantityChange,
}: QuantitySelectorProps) {
  return (
    <div className="space-y-2">
      <Label>Cantidad</Label>
      <div className="flex items-center gap-3">
        <div className="flex items-center border border-border rounded-lg">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
            disabled={quantity <= 1}
            className="h-8 w-8 p-0"
            aria-label="Decrease quantity"
          >
            -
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
            onClick={() =>
              onQuantityChange(Math.min(maxQuantity, quantity + 1))
            }
            disabled={quantity >= maxQuantity}
            className="h-8 w-8 p-0"
            aria-label="Increase quantity"
          >
            +
          </Button>
        </div>
        <span className="text-sm text-muted-foreground">
          Subtotal: {formatPriceCOP(calculateSubtotal(price, quantity))}
        </span>
      </div>
    </div>
  );
}

interface ProductQuickAddDialogContentProps {
  product: ProductBasic;
  initialColor?: string;
  initialSize?: string;
  initialQuantity?: number;
  onClose: () => void;
  onAdded?: () => void;
}

export function ProductQuickAddDialogContent({
  product,
  initialColor = "",
  initialSize = "",
  initialQuantity = 1,
  onClose,
  onAdded,
}: ProductQuickAddDialogContentProps) {
  const { addToCart: addToCartContext } = useCart();
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [selectedSize, setSelectedSize] = useState(initialSize);
  const [quantity, setQuantity] = useState(initialQuantity);
  const [isAdding, setIsAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const colors = product.colors || [];
  const sizes = product.sizes || [];

  const colorOptions = colors.map((c: any) => {
    if (typeof c === "string") return { id: c, name: c, available: true };
    return { id: c.id, name: c.name, available: c.available ?? true };
  });

  const sizeOptions = sizes.map((s: any) => {
    if (typeof s === "string") return { id: s, name: s, available: true };
    return { id: s.id, name: s.name, available: s.available ?? true };
  });

  const canAdd =
    (colorOptions.length === 0 || selectedColor) &&
    (sizeOptions.length === 0 || selectedSize) &&
    product.stock > 0;

  const handleAddToCart = async () => {
    if (!canAdd) return;

    setIsAdding(true);
    try {
      const imageUrl = getMainImageUrl(product.images) || product.image || "";

      await addToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice ?? undefined,
        image: imageUrl,
        selectedColor: selectedColor || "default",
        selectedSize: selectedSize || "default",
        quantity,
        stock: product.stock,
      });

      addToCartContext(
        {
          id: product.id,
          name: product.name,
          price: product.price,
          originalPrice: product.originalPrice ?? undefined,
          rating: 0,
          reviews: 0,
          image: imageUrl,
          images: [],
          colors: [],
          sizes: [],
          description: "",
          category: (product as any).category || "",
          features: [],
          slug: product.id,
        },
        selectedColor || "default",
        selectedSize || "default",
        quantity,
      );

      setAdded(true);
      toastSuccess("Producto agregado", `${product.name} se agregó al carrito`);
      window.dispatchEvent(new Event("cart-updated"));
      setTimeout(() => {
        setAdded(false);
        setSelectedColor("");
        setSelectedSize("");
        setQuantity(1);
        onClose();
        onAdded?.();
      }, 1500);
    } catch (error) {
      console.error("Error adding to cart:", error);
      toastError(
        "Error al agregar",
        "No se pudo agregar el producto al carrito",
      );
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-4 py-4">
      <div className="flex items-center gap-4">
        <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
          <Image
            src={getSupabaseImageUrl(
              getMainImageUrl(product.images) || product.image || "",
            )}
            alt={product.name}
            fill
            sizes="80px"
            quality={60}
            className="object-cover"
          />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg">
              {formatPriceCOP(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="text-sm text-muted-foreground line-through">
                  {formatPriceCOP(product.originalPrice)}
                </span>
                <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded">
                  -
                  {calculateDiscountPercentage(
                    product.originalPrice,
                    product.price,
                  )}
                  %
                </span>
              </>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {product.stock > 0 ? `${product.stock} disponibles` : "Agotado"}
          </p>
        </div>
      </div>

      <ProductOptionSelector
        options={colorOptions}
        selected={selectedColor}
        onSelect={setSelectedColor}
        label="Color"
      />

      <ProductOptionSelector
        options={sizeOptions}
        selected={selectedSize}
        onSelect={setSelectedSize}
        label="Talla"
      />

      <QuantitySelector
        quantity={quantity}
        maxQuantity={product.stock}
        price={product.price}
        onQuantityChange={setQuantity}
      />

      <Button
        className="w-full"
        onClick={handleAddToCart}
        disabled={!canAdd || isAdding || added}
      >
        {added
          ? "Agregado"
          : isAdding
            ? "Agregando..."
            : canAdd
              ? "Agregar al carrito"
              : "Selecciona las opciones"}
      </Button>
    </div>
  );
}
