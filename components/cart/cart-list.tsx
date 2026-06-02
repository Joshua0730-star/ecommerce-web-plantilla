"use client";

import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { CartItemComponent } from "@/components/cart/cart-item";
import { toastSuccess, toastError } from "@/components/notifications/toast";
import type { CartItem } from "@/lib/cart/service";
import type { ProductVariantsMap } from "@/app/actions/cart";

interface CartListProps {
  initialItems: CartItem[];
  sessionId: string;
}

export function CartList({ initialItems, sessionId }: CartListProps) {
  const [items, setItems] = useState<CartItem[]>(initialItems);
  const [isLoading, setIsLoading] = useState(false);
  const [variantsMap, setVariantsMap] = useState<ProductVariantsMap>({});

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  useEffect(() => {
    const productIds = [...new Set(items.map((i) => i.productId))];
    if (productIds.length === 0) {
      setVariantsMap({});
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { getCartProductsVariants } = await import("@/app/actions/cart");
        const map = await getCartProductsVariants(productIds);
        if (!cancelled) setVariantsMap(map);
      } catch (error) {
        console.error("Error loading variants:", error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [items.map((i) => i.productId).join("|")]);

  const handleChangeVariant = async (
    productId: string,
    fromColor: string,
    fromSize: string,
    toColor: string,
    toSize: string,
  ) => {
    setIsLoading(true);
    try {
      const { changeCartItemVariant } = await import("@/app/actions/cart");
      const result = await changeCartItemVariant({
        productId,
        fromColor,
        fromSize,
        toColor,
        toSize,
      });
      if (!result.success) {
        toastError(
          "No se pudo cambiar la variante",
          result.error || "Inténtalo de nuevo",
        );
      } else {
        setItems(result.items);
        toastSuccess("Variante actualizada", `Ahora: ${toColor} / ${toSize}`);
        window.dispatchEvent(new Event("cart-updated"));
      }
    } catch (error) {
      console.error("Error changing variant:", error);
      toastError("Error", "No se pudo cambiar la variante");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateQuantity = async (
    productId: string,
    color: string,
    size: string,
    quantity: number,
  ) => {
    if (quantity < 1) return;
    setItems((prev) =>
      prev.map((it) =>
        it.productId === productId &&
        it.selectedColor === color &&
        it.selectedSize === size
          ? { ...it, quantity }
          : it,
      ),
    );
    setIsLoading(true);
    try {
      const { updateItemQuantity } = await import("@/app/actions/cart");
      const updated = await updateItemQuantity(
        productId,
        color,
        size,
        quantity,
      );
      if (updated.length > 0) setItems(updated);
      window.dispatchEvent(new Event("cart-updated"));
    } catch (error) {
      console.error("Error updating quantity:", error);
      toastError("Error", "No se pudo actualizar la cantidad");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveItem = async (id: string, color: string, size: string) => {
    setIsLoading(true);
    try {
      const { removeFromCart } = await import("@/app/actions/cart");
      const updated = await removeFromCart(id, color, size);
      setItems(updated);
      toastSuccess("Producto eliminado", "El producto se eliminó del carrito");
      window.dispatchEvent(new Event("cart-updated"));
    } catch (error) {
      console.error("Error removing item:", error);
      toastError("Error", "No se pudo eliminar el producto");
    } finally {
      setIsLoading(false);
    }
  };

  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  const shipping = subtotal >= 50000 ? 0 : 8000;
  const tax = Math.round(subtotal * 0.19);
  const discount = 0;
  const total = subtotal + shipping + tax - discount;

  if (items.length === 0) {
    return (
      <div className="text-center space-y-6 py-20">
        <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto">
          <ShoppingBag className="h-12 w-12 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-2">Tu carrito está vacío</h2>
          <p className="text-muted-foreground">
            Agrega algunos productos increíbles a tu carrito y regresa aquí para
            finalizar tu compra.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <CartItemComponent
          key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`}
          item={{
            productId: item.productId,
            name: item.name,
            price: item.price,
            originalPrice: item.originalPrice,
            image: item.image,
            selectedColor: item.selectedColor,
            selectedSize: item.selectedSize,
            quantity: item.quantity,
            stock: item.stock,
          }}
          onUpdateQuantity={handleUpdateQuantity}
          onRemove={() =>
            handleRemoveItem(
              item.productId,
              item.selectedColor ?? "",
              item.selectedSize ?? "",
            )
          }
          availableVariants={variantsMap[item.productId] || []}
          onChangeVariant={(toColor, toSize) =>
            handleChangeVariant(
              item.productId,
              item.selectedColor ?? "",
              item.selectedSize ?? "",
              toColor,
              toSize,
            )
          }
        />
      ))}
    </div>
  );
}
