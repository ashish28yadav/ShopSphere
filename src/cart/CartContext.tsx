import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getApiErrorMessage } from "../api/client";
import { addCartItem, clearCart as clearServerCart, getCart, mapProduct, removeCartItem, updateCartItem, type CartDto } from "../api/services";
import { useAuth } from "../auth/AuthContext";
import type { Cart, CartPriceSummary } from "../data/cart-pricing";
import { getCartPriceSummary } from "../data/cart-pricing";
import type { Product } from "../data/products";

const GUEST_CART_KEY = "shopsphere-guest-cart";
const CART_MERGE_KEY = "shopsphere-cart-merge";

interface CartMergePlan {
  userId: number;
  quantities: Record<string, number>;
}

interface GuestCartItem {
  product: Product;
  quantity: number;
}

interface CartContextValue {
  cart: Cart;
  summary: CartPriceSummary;
  loading: boolean;
  error: string;
  add: (product: Product, quantity?: number) => Promise<void>;
  changeQuantity: (productId: number, quantity: number) => Promise<void>;
  remove: (productId: number) => Promise<void>;
  clear: () => Promise<void>;
  dismissError: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readGuestCart(): GuestCartItem[] {
  const saved = window.localStorage.getItem(GUEST_CART_KEY);
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) throw new Error("Saved guest cart is invalid.");
  return parsed.filter((entry): entry is GuestCartItem =>
    typeof entry === "object" && entry !== null && "product" in entry && "quantity" in entry &&
    typeof entry.quantity === "number" && Number.isInteger(entry.quantity) && entry.quantity > 0,
  );
}

function cartFromDto(dto: CartDto) {
  const lines = dto.items.map((item) => ({
    product: mapProduct({
      id: item.productId,
      sku: item.sku,
      name: item.name,
      brand: item.brand,
      category: item.category,
      price: item.unitPrice,
      originalPrice: item.originalUnitPrice,
      rating: 0,
      reviewCount: 0,
      stockQuantity: item.stockQuantity,
      image: item.image,
    }),
    quantity: item.quantity,
    originalLineTotal: item.originalUnitPrice * item.quantity,
    lineTotal: item.lineTotal,
    savings: item.savings,
  }));
  const quantities = Object.fromEntries(lines.map((line) => [line.product.id, line.quantity]));
  return {
    cart: quantities,
    summary: {
      lines,
      itemCount: dto.itemCount,
      originalSubtotal: dto.originalSubtotal,
      productSavings: dto.productSavings,
      subtotal: dto.subtotal,
      delivery: dto.delivery,
      total: dto.estimatedTotal,
      freeDeliveryThreshold: dto.subtotal + dto.amountUntilFreeDelivery,
      amountUntilFreeDelivery: dto.amountUntilFreeDelivery,
    } satisfies CartPriceSummary,
  };
}

function guestCartState(entries: GuestCartItem[]) {
  const quantities = Object.fromEntries(entries.map(({ product, quantity }) => [product.id, quantity]));
  return {
    cart: quantities,
    summary: getCartPriceSummary(quantities, entries.map((entry) => entry.product)),
  };
}

function persistGuestCart(entries: GuestCartItem[]) {
  window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
}

function readCartMergePlan(): CartMergePlan | null {
  const saved = window.localStorage.getItem(CART_MERGE_KEY);
  if (!saved) return null;
  try {
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed === "object" && parsed !== null &&
      "userId" in parsed && typeof parsed.userId === "number" &&
      "quantities" in parsed && typeof parsed.quantities === "object" && parsed.quantities !== null &&
      Object.entries(parsed.quantities).every(([id, quantity]) =>
        /^\d+$/.test(id) && typeof quantity === "number" && Number.isInteger(quantity) && quantity > 0,
      )
    ) return parsed as CartMergePlan;
  } catch (cause) {
    console.error("Could not read the saved cart-transfer entry.", cause);
    throw new Error("The saved cart transfer could not be read. Clear the damaged cart-transfer entry and sign in again.");
  }
  throw new Error("The saved cart transfer is invalid. Clear the damaged cart-transfer entry and sign in again.");
}

async function mergeGuestCart(userId: number): Promise<CartDto> {
  let plan = readCartMergePlan();
  if (plan && plan.userId !== userId) {
    throw new Error("A cart transfer for another account is unfinished. Sign in to that account to finish it.");
  }

  if (!plan) {
    const pendingGuestItems = readGuestCart();
    if (!pendingGuestItems.length) return getCart();
    const existing = await getCart();
    const quantities: Record<string, number> = Object.fromEntries(
      existing.items.map((item) => [String(item.productId), item.quantity]),
    );
    for (const item of pendingGuestItems) {
      const key = String(item.product.id);
      quantities[key] = (quantities[key] ?? 0) + item.quantity;
    }
    plan = { userId, quantities };
    window.localStorage.setItem(CART_MERGE_KEY, JSON.stringify(plan));
  }

  for (const [productId, quantity] of Object.entries(plan.quantities)) {
    await updateCartItem(Number(productId), quantity);
  }
  window.localStorage.removeItem(CART_MERGE_KEY);
  window.localStorage.removeItem(GUEST_CART_KEY);
  return getCart();
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [initialGuestCart] = useState(() => {
    try {
      return { entries: readGuestCart(), error: "" };
    } catch (cause) {
      console.error("Could not restore the guest cart.", cause);
      return {
        entries: [] as GuestCartItem[],
        error: cause instanceof Error ? `Your saved cart could not be restored: ${cause.message}` : "Your saved cart could not be restored.",
      };
    }
  });
  const [guestEntries, setGuestEntries] = useState<GuestCartItem[]>(initialGuestCart.entries);
  const [state, setState] = useState(() => guestCartState(guestEntries));
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState(initialGuestCart.error);
  const cartLoadPromises = useRef(new Map<number, Promise<CartDto>>());

  useEffect(() => {
    if (!user) {
      cartLoadPromises.current.clear();
      setState(guestCartState(guestEntries));
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    let request = cartLoadPromises.current.get(user.id);
    if (!request) {
      request = mergeGuestCart(user.id);
      cartLoadPromises.current.set(user.id, request);
    }
    request
      .then((dto) => {
        if (active) {
          setState(cartFromDto(dto));
          setGuestEntries((current) => current.length > 0 ? [] : current);
          setError("");
        }
      })
      .catch((cause) => {
        cartLoadPromises.current.delete(user.id);
        if (active) setError(getApiErrorMessage(cause));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user, guestEntries]);

  const execute = useCallback(async (action: () => Promise<CartDto>) => {
    setError("");
    try {
      const dto = await action();
      setState(cartFromDto(dto));
    } catch (cause) {
      const message = getApiErrorMessage(cause);
      setError(message);
      throw new Error(message);
    }
  }, []);

  const add = useCallback(async (product: Product, quantity = 1) => {
    if (user) return execute(() => addCartItem(product.id, quantity));
    const existing = guestEntries.find((item) => item.product.id === product.id);
    if (product.stock !== undefined && quantity + (existing?.quantity ?? 0) > product.stock) {
      const message = `Only ${Math.max(0, product.stock - (existing?.quantity ?? 0))} more available.`;
      setError(message);
      throw new Error(message);
    }
    const next = existing
      ? guestEntries.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item)
      : [...guestEntries, { product, quantity }];
    persistGuestCart(next);
    setGuestEntries(next);
    setState(guestCartState(next));
  }, [execute, guestEntries, user]);

  const changeQuantity = useCallback(async (productId: number, quantity: number) => {
    if (user) {
      if (quantity <= 0) return execute(() => removeCartItem(productId));
      return execute(() => updateCartItem(productId, quantity));
    }
    const item = guestEntries.find((entry) => entry.product.id === productId);
    if (quantity > 0 && item?.product.stock !== undefined && quantity > item.product.stock) {
      const message = `Only ${item.product.stock} of this item are available.`;
      setError(message);
      throw new Error(message);
    }
    const next = quantity <= 0 ? guestEntries.filter((item) => item.product.id !== productId) :
      guestEntries.map((item) => item.product.id === productId ? { ...item, quantity } : item);
    persistGuestCart(next);
    setGuestEntries(next);
    setState(guestCartState(next));
  }, [execute, guestEntries, user]);

  const remove = useCallback(async (productId: number) => changeQuantity(productId, 0), [changeQuantity]);

  const clear = useCallback(async () => {
    if (user) {
      setError("");
      try { await clearServerCart(); setState(cartFromDto({ id: 0, items: [], itemCount: 0, originalSubtotal: 0, productSavings: 0, subtotal: 0, delivery: 0, estimatedTotal: 0, amountUntilFreeDelivery: 50 })); }
      catch (cause) { const message = getApiErrorMessage(cause); setError(message); throw new Error(message); }
      return;
    }
    setGuestEntries([]);
    persistGuestCart([]);
    setState(guestCartState([]));
  }, [user]);

  const value = useMemo(() => ({
    ...state, loading, error, add, changeQuantity, remove, clear, dismissError: () => setError(""),
  }), [state, loading, error, add, changeQuantity, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within CartProvider.");
  return value;
}
