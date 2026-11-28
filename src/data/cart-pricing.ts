import type { Product } from "./products";

export type Cart = Record<number, number>;

export interface CartLine {
  product: Product;
  quantity: number;
  originalLineTotal: number;
  lineTotal: number;
  savings: number;
}

export interface CartPriceSummary {
  lines: CartLine[];
  itemCount: number;
  originalSubtotal: number;
  productSavings: number;
  subtotal: number;
  delivery: number;
  total: number;
  freeDeliveryThreshold: number;
  amountUntilFreeDelivery: number;
}

const FREE_DELIVERY_THRESHOLD = 50;
const STANDARD_DELIVERY_CHARGE = 6.95;

export function getCartPriceSummary(cart: Cart, products: Product[]): CartPriceSummary {
  const lines = products
    .filter((product) => (cart[product.id] ?? 0) > 0)
    .map((product) => {
      const quantity = cart[product.id];
      const originalLineTotal = product.originalPrice * quantity;
      const lineTotal = product.price * quantity;
      return {
        product,
        quantity,
        originalLineTotal,
        lineTotal,
        savings: originalLineTotal - lineTotal,
      };
    });
  const itemCount = lines.reduce((total, line) => total + line.quantity, 0);
  const originalSubtotal = lines.reduce((total, line) => total + line.originalLineTotal, 0);
  const subtotal = lines.reduce((total, line) => total + line.lineTotal, 0);
  const productSavings = originalSubtotal - subtotal;
  const delivery = itemCount === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_CHARGE;

  return {
    lines,
    itemCount,
    originalSubtotal,
    productSavings,
    subtotal,
    delivery,
    total: subtotal + delivery,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    amountUntilFreeDelivery: Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal),
  };
}

export function loadSavedCart(storage: Storage): Cart {
  const saved = storage.getItem("shopsphere-cart");
  if (!saved) return {};

  const value: unknown = JSON.parse(saved);
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Saved cart data is not a valid cart.");
  }

  const cart: Cart = {};
  for (const [id, quantity] of Object.entries(value)) {
    const productId = Number(id);
    if (!Number.isInteger(productId) || typeof quantity !== "number" || !Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Saved cart contains an invalid product quantity.");
    }
    cart[productId] = quantity;
  }
  return cart;
}
