"use client";

import type React from "react";
import { useEffect } from "react";
import {
  createContext,
  useContext,
  useReducer,
  useCallback,
  type ReactNode,
} from "react";
import { generateToastId } from "@/lib/utils/id";

interface Product {
  id: string;
  slug: string;
  name: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviews: number;
  image: string;
  images: string[];
  colors: string[];
  sizes: string[];
  description: string;
  category: string;
  features: string[];
}

interface CartItem extends Product {
  productId: string;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
}

interface Toast {
  id: string;
  type: "success" | "error" | "info" | "warning";
  title: string;
  message?: string;
  actionUrl?: string;
  actionLabel?: string;
  duration?: number;
}

interface AppState {
  cart: CartItem[];
  wishlist: Product[];
  comparison: Product[];
  toasts: Toast[];
  isCartOpen: boolean;
  isMobileMenuOpen: boolean;
}

type AppAction =
  | { type: "ADD_TO_CART"; payload: CartItem }
  | { type: "REMOVE_FROM_CART"; payload: string }
  | { type: "UPDATE_CART_QUANTITY"; payload: { id: string; quantity: number } }
  | { type: "CLEAR_CART" }
  | { type: "SET_CART"; payload: CartItem[] }
  | { type: "TOGGLE_WISHLIST"; payload: Product }
  | { type: "SET_WISHLIST"; payload: Product[] }
  | { type: "ADD_TO_COMPARISON"; payload: Product }
  | { type: "REMOVE_FROM_COMPARISON"; payload: string }
  | { type: "CLEAR_COMPARISON" }
  | { type: "ADD_TOAST"; payload: Toast }
  | { type: "REMOVE_TOAST"; payload: string }
  | { type: "TOGGLE_CART" }
  | { type: "TOGGLE_MOBILE_MENU" };

const CART_STORAGE_KEY = "capsbro_cart";
const WISHLIST_STORAGE_KEY = "capsbro_wishlist";

function loadFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === "undefined") return defaultValue;
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    console.error("Failed to save to localStorage");
  }
}

const initialState: AppState = {
  cart: [],
  wishlist: [],
  comparison: [],
  toasts: [],
  isCartOpen: false,
  isMobileMenuOpen: false,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "ADD_TO_CART": {
      const existingItem = state.cart.find(
        (item) =>
          item.productId === action.payload.productId &&
          item.selectedColor === action.payload.selectedColor &&
          item.selectedSize === action.payload.selectedSize,
      );

      if (existingItem) {
        return {
          ...state,
          cart: state.cart.map((item) =>
            item.productId === action.payload.productId &&
            item.selectedColor === action.payload.selectedColor &&
            item.selectedSize === action.payload.selectedSize
              ? { ...item, quantity: item.quantity + action.payload.quantity }
              : item,
          ),
        };
      }

      return {
        ...state,
        cart: [...state.cart, action.payload],
      };
    }

    case "REMOVE_FROM_CART": {
      const payloadId = action.payload.split("-")[0];
      const payloadColor = action.payload.split("-")[1];
      const payloadSize = action.payload.split("-")[2];
      const filtered = state.cart.filter(
        (item) =>
          !(
            (item.productId === payloadId || item.id === payloadId) &&
            item.selectedColor === payloadColor &&
            item.selectedSize === payloadSize
          ),
      );
      return {
        ...state,
        cart: filtered,
      };
    }

    case "UPDATE_CART_QUANTITY": {
      return {
        ...state,
        cart: state.cart.map((item) =>
          item.productId === action.payload.id || item.id === action.payload.id
            ? { ...item, quantity: action.payload.quantity }
            : item,
        ),
      };
    }

    case "CLEAR_CART": {
      return {
        ...state,
        cart: [],
      };
    }

    case "SET_CART": {
      return {
        ...state,
        cart: action.payload,
      };
    }

    case "TOGGLE_WISHLIST": {
      const isInWishlist = state.wishlist.some(
        (item) => item.id === action.payload.id,
      );
      return {
        ...state,
        wishlist: isInWishlist
          ? state.wishlist.filter((item) => item.id !== action.payload.id)
          : [...state.wishlist, action.payload],
      };
    }

    case "SET_WISHLIST": {
      return {
        ...state,
        wishlist: action.payload,
      };
    }

    case "ADD_TO_COMPARISON": {
      if (state.comparison.length >= 4) {
        return state;
      }

      const isInComparison = state.comparison.some(
        (item) => item.id === action.payload.id,
      );
      if (isInComparison) {
        return state;
      }

      return {
        ...state,
        comparison: [...state.comparison, action.payload],
      };
    }

    case "REMOVE_FROM_COMPARISON": {
      return {
        ...state,
        comparison: state.comparison.filter(
          (item) => item.id !== action.payload,
        ),
      };
    }

    case "CLEAR_COMPARISON": {
      return {
        ...state,
        comparison: [],
      };
    }

    case "ADD_TOAST": {
      return {
        ...state,
        toasts: [...state.toasts, action.payload],
      };
    }

    case "REMOVE_TOAST": {
      return {
        ...state,
        toasts: state.toasts.filter((toast) => toast.id !== action.payload),
      };
    }

    case "TOGGLE_CART": {
      return {
        ...state,
        isCartOpen: !state.isCartOpen,
      };
    }

    case "TOGGLE_MOBILE_MENU": {
      return {
        ...state,
        isMobileMenuOpen: !state.isMobileMenuOpen,
      };
    }

    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    const savedCart = loadFromStorage<CartItem[]>(CART_STORAGE_KEY, []);
    const savedWishlist = loadFromStorage<Product[]>(WISHLIST_STORAGE_KEY, []);

    if (savedCart.length > 0) {
      dispatch({ type: "SET_CART", payload: savedCart });
    }

    if (savedWishlist.length > 0) {
      dispatch({ type: "SET_WISHLIST", payload: savedWishlist });

      // Validate wishlist against backend; remove items whose products
      // were deleted or deactivated.
      const ids = savedWishlist.map((p) => p.id).filter(Boolean);
      if (ids.length > 0) {
        fetch("/api/products/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!data?.validIds) return;
            const validSet = new Set<string>(data.validIds);
            const filtered = savedWishlist.filter((p) => validSet.has(p.id));
            if (filtered.length !== savedWishlist.length) {
              dispatch({ type: "SET_WISHLIST", payload: filtered });
            }
          })
          .catch(() => {});
      }
    }
  }, []);

  useEffect(() => {
    saveToStorage(CART_STORAGE_KEY, state.cart);
  }, [state.cart]);

  useEffect(() => {
    saveToStorage(WISHLIST_STORAGE_KEY, state.wishlist);
  }, [state.wishlist]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}

// Helper hooks
export function useCart() {
  const { state, dispatch } = useApp();

  const addToCart = (
    product: Product,
    selectedColor: string,
    selectedSize: string,
    quantity = 1,
  ) => {
    const cartItem: CartItem = {
      ...product,
      productId: product.id,
      quantity,
      selectedColor,
      selectedSize,
    };
    dispatch({ type: "ADD_TO_CART", payload: cartItem });

    // Add success toast
    dispatch({
      type: "ADD_TOAST",
      payload: {
        id: generateToastId(),
        type: "success",
        title: "Producto agregado",
        message: `${product.name} se agregó al carrito`,
        duration: 3000,
      },
    });
  };

  const removeFromCart = (id: string, color: string, size: string) => {
    dispatch({ type: "REMOVE_FROM_CART", payload: `${id}-${color}-${size}` });
  };

  const updateQuantity = (id: string, quantity: number) => {
    dispatch({ type: "UPDATE_CART_QUANTITY", payload: { id, quantity } });
  };

  const clearCart = () => {
    dispatch({ type: "CLEAR_CART" });
  };

  const toggleCart = () => {
    dispatch({ type: "TOGGLE_CART" });
  };

  const cartTotal = state.cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  const cartItemsCount = state.cart.length;

  return {
    cart: state.cart,
    cartTotal,
    cartItemsCount,
    isCartOpen: state.isCartOpen,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    toggleCart,
  };
}

export function useWishlist() {
  const { state, dispatch } = useApp();

  const toggleWishlist = (product: Product) => {
    const isCurrentlyInWishlist = state.wishlist.some(
      (item) => item.id === product.id,
    );
    dispatch({ type: "TOGGLE_WISHLIST", payload: product });

    if (isCurrentlyInWishlist) {
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: generateToastId(),
          type: "info",
          title: "Eliminado de favoritos",
          message: `${product.name} se eliminó de tus favoritos`,
          duration: 6000,
        },
      });
    } else {
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: generateToastId(),
          type: "success",
          title: "Agregado a favoritos",
          message: `${product.name} se agregó a tus favoritos`,
          actionUrl: "/wishlist",
          actionLabel: "Ver favoritos",
          duration: 6000,
        },
      });
    }
  };

  const isInWishlist = (productId: string) => {
    return state.wishlist.some((item) => item.id === productId);
  };

  return {
    wishlist: state.wishlist,
    toggleWishlist,
    isInWishlist,
  };
}

export function useComparison() {
  const { state, dispatch } = useApp();

  const addToComparison = (product: Product) => {
    if (state.comparison.length >= 4) {
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: generateToastId(),
          type: "warning",
          title: "Límite alcanzado",
          message: "Solo puedes comparar hasta 4 productos",
          duration: 3000,
        },
      });
      return;
    }

    dispatch({ type: "ADD_TO_COMPARISON", payload: product });
    dispatch({
      type: "ADD_TOAST",
      payload: {
        id: generateToastId(),
        type: "success",
        title: "Agregado a comparación",
        message: `${product.name} se agregó para comparar`,
        duration: 3000,
      },
    });
  };

  const removeFromComparison = (productId: string) => {
    dispatch({ type: "REMOVE_FROM_COMPARISON", payload: productId });
  };

  const clearComparison = () => {
    dispatch({ type: "CLEAR_COMPARISON" });
  };

  return {
    comparison: state.comparison,
    addToComparison,
    removeFromComparison,
    clearComparison,
  };
}

export function useToasts() {
  const { state, dispatch } = useApp();

  const addToast = useCallback(
    (toast: Omit<Toast, "id">) => {
      dispatch({
        type: "ADD_TOAST",
        payload: {
          ...toast,
          id: generateToastId(),
        },
      });
    },
    [dispatch],
  );

  const removeToast = useCallback(
    (id: string) => {
      dispatch({ type: "REMOVE_TOAST", payload: id });
    },
    [dispatch],
  );

  return {
    toasts: state.toasts,
    addToast,
    removeToast,
  };
}
