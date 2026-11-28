import { Minus, Plus, Trash2, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import { money } from "./ProductCard";
import type { CartLine } from "../data/cart-pricing";

export default function CartLineItem({
  line,
  onChangeQuantity,
  onRemove,
  readOnly = false,
}: {
  line: CartLine;
  onChangeQuantity?: (productId: number, quantity: number) => void;
  onRemove?: (productId: number) => void;
  readOnly?: boolean;
}) {
  const { product, quantity, lineTotal, savings } = line;

  return (
    <article className="cart-page-item">
      <Link className="cart-page-item-image" to={`/products/${product.id}`}>
        <img src={product.image} alt={product.title} />
      </Link>
      <div className="cart-page-item-info">
        <p className="product-category">{product.category} · {product.brand}</p>
        <h3><Link to={`/products/${product.id}`}>{product.title}</Link></h3>
        <p className="cart-page-stock">{(product.stock ?? 0) > 0 ? "In stock and ready to ship" : "Currently unavailable"}</p>
        <p className="cart-page-delivery"><Truck size={14} />{product.delivery}</p>
        {readOnly ? (
          <p className="checkout-quantity">Quantity: {quantity}</p>
        ) : (
          <div className="cart-line-actions">
            <div className="cart-page-quantity" aria-label={`Quantity ${quantity}`}>
              <button
                type="button"
                aria-label={`Decrease ${product.title} quantity`}
                onClick={() => onChangeQuantity?.(product.id, quantity - 1)}
              >
                <Minus size={13} />
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                aria-label={`Increase ${product.title} quantity`}
                disabled={quantity >= (product.stock ?? Number.POSITIVE_INFINITY)}
                onClick={() => onChangeQuantity?.(product.id, quantity + 1)}
              >
                <Plus size={13} />
              </button>
            </div>
            <button type="button" className="cart-remove-link" onClick={() => onRemove?.(product.id)}>
              <Trash2 size={13} /> Remove
            </button>
          </div>
        )}
      </div>
      <div className="cart-page-item-price">
        <strong>{money(lineTotal)}</strong>
        <span className="original-price">{money(product.originalPrice * quantity)}</span>
        {savings > 0 && <small>You save {money(savings)}</small>}
      </div>
    </article>
  );
}
