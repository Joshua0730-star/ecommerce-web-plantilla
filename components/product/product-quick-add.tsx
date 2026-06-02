"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProductQuickAddDialogContent } from "./product-quick-add-dialog";
import { toastSuccess, toastError } from "@/components/notifications/toast";
import { addToCart } from "@/app/actions/cart";
import { useCart } from "@/contexts/app-context";
import { formatPriceCOP, calculateDiscountPercentage } from "@/lib/utils/price";
import { getMainImageUrl } from "@/lib/utils/image";
import type { ProductBasic, ProductColor, ProductSize } from "@/types";

interface ProductQuickAddTriggerProps {
  children: React.ReactNode;
  onClick?: () => void | Promise<void>;
}

function ProductQuickAddTrigger({
  children,
  onClick,
}: ProductQuickAddTriggerProps) {
  return (
    <div
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick?.();
      }}
      className="cursor-pointer"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      {children}
    </div>
  );
}

interface ProductQuickAddModalProps {
  product: ProductBasic;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded?: () => void;
  initialColor?: string;
  initialSize?: string;
  initialQuantity?: number;
}

export function ProductQuickAddModal({
  product,
  open,
  onOpenChange,
  onAdded,
  initialColor,
  initialSize,
  initialQuantity,
}: ProductQuickAddModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Agregar al carrito</DialogTitle>
          <DialogDescription>{product.name}</DialogDescription>
        </DialogHeader>
        <ProductQuickAddDialogContent
          product={product}
          initialColor={initialColor}
          initialSize={initialSize}
          initialQuantity={initialQuantity}
          onClose={() => onOpenChange(false)}
          onAdded={onAdded}
        />
      </DialogContent>
    </Dialog>
  );
}

interface ProductQuickAddProps {
  product: ProductBasic;
  initialColor?: string;
  initialSize?: string;
  initialQuantity?: number;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onAdded?: () => void;
}

export function ProductQuickAdd({
  product,
  initialColor,
  initialSize,
  initialQuantity,
  children,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  onAdded,
}: ProductQuickAddProps) {
  const { addToCart: addToCartContext } = useCart();
  const [internalOpen, setInternalOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState(initialColor || "");
  const [selectedSize, setSelectedSize] = useState(initialSize || "");
  const [quantity, setQuantity] = useState(initialQuantity || 1);
  const [isAdding, setIsAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (initialColor) setSelectedColor(initialColor);
    if (initialSize) setSelectedSize(initialSize);
  }, [initialColor, initialSize]);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;

  const colors = product.colors || [];
  const sizes = product.sizes || [];

  const hasColors = colors.length > 0;
  const hasSizes = sizes.length > 0;

  const currentStock = (() => {
    if (!selectedColor || !selectedSize) return product.stock;
    const color = (colors as ProductColor[]).find(
      (c) => c.id.toLowerCase() === selectedColor.toLowerCase(),
    );
    const size = (sizes as ProductSize[]).find(
      (s) => s.id.toUpperCase() === selectedSize.toUpperCase(),
    );
    if (!color?.available || !size?.available) return 0;
    if (!hasColors || !hasSizes) return product.stock;
    return product.stock;
  })();

  const canAdd =
    (!hasColors || selectedColor) &&
    (!hasSizes || selectedSize) &&
    currentStock > 0;

  const handleAddToCart = async () => {
    if (!canAdd) {
      setOpen(true);
      return;
    }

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
          slug: product.id,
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
          category: product.category || "",
          features: [],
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
    <>
      <ProductQuickAddTrigger onClick={handleAddToCart}>
        {children}
      </ProductQuickAddTrigger>

      <Dialog open={isOpen} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Agregar al carrito</DialogTitle>
            <DialogDescription>{product.name}</DialogDescription>
          </DialogHeader>
          <ProductQuickAddDialogContent
            product={product}
            initialColor={selectedColor}
            initialSize={selectedSize}
            initialQuantity={quantity}
            onClose={() => setOpen(false)}
            onAdded={onAdded}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
