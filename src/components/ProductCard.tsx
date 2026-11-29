import { useState } from "react";
import { ArrowRight, Check, ShoppingBag, Star, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import type { Product } from "../data/products";

export const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);

export function ProductCard({
  product,
  onAdd,
  quantity = 0,
}: {
  product: Product;
  onAdd: (product: Product) => void | Promise<void>;
  quantity?: number;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [addError, setAddError] = useState("");
  const discount = product.originalPrice > 0 ? Math.round((1 - product.price / product.originalPrice) * 100) : 0;
  const unavailable = product.stock === 0 || (product.stock !== undefined && quantity >= product.stock);
  const addToCart = async () => {
    setAddError("");
    try {
      await onAdd(product);
    } catch (cause) {
      setAddError(cause instanceof Error ? cause.message : "The product could not be added to your cart.");
    }
  };

  return (
    <article className="product-card group">
      <div className="product-image-wrap">
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <Link to={`/products/${product.id}`} aria-label={`View ${product.title}`}>
          {imageFailed ? (
            <div className="image-fallback" role="img" aria-label={`${product.category} product image unavailable`}>
              <ShoppingBag size={26} />
              <span>Image unavailable</span>
            </div>
          ) : (
            <img src={product.image} alt={product.title} loading="lazy" onError={() => setImageFailed(true)} />
          )}
        </Link>
      </div>
      <div className="product-info">
        <p className="product-category">{product.category}</p>
        <h3><Link to={`/products/${product.id}`}>{product.title}</Link></h3>
        <div className="rating-line" aria-label={`${product.rating} out of 5 stars`}>
          <span className="stars" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <Star key={index} size={13} fill={index < Math.round(product.rating) ? "currentColor" : "none"} />
            ))}
          </span>
          <span className="review-count">{product.reviewCount.toLocaleString()}</span>
        </div>
        <div className="price-line">
          <span className="price">{money(product.price)}</span>
          {product.originalPrice > product.price && <><span className="original-price">{money(product.originalPrice)}</span><span className="discount">{discount}% off</span></>}
        </div>
        <p className="delivery-line"><Truck size={14} />{product.delivery}</p>
        <button className={`add-button ${quantity > 0 ? "added" : ""}`} disabled={unavailable} onClick={() => void addToCart()}>
          {unavailable ? quantity > 0 ? "Stock limit reached" : "Out of stock" : quantity > 0 ? <><Check size={16} /> Added · {quantity}</> : <>Add to cart <ArrowRight size={15} /></>}
        </button>
        {addError && <p className="product-card-error" role="alert">{addError}</p>}
      </div>
    </article>
  );
}
