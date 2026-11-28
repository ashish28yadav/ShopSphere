import { useState } from "react";
import { ArrowRight, Check, Heart, ShoppingBag, Star, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import type { Product } from "../data/products";

export const money = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);

export function ProductCard({
  product,
  onAdd,
  quantity = 0,
}: {
  product: Product;
  onAdd: (product: Product) => void;
  quantity?: number;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const discount = Math.round((1 - product.price / product.originalPrice) * 100);
  const unavailable = product.stock === 0 || (product.stock !== undefined && quantity >= product.stock);

  return (
    <article className="product-card group">
      <div className="product-image-wrap">
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <button className="favorite-button" aria-label={`Save ${product.title}`}>
          <Heart size={17} strokeWidth={1.8} />
        </button>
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
          <span className="original-price">{money(product.originalPrice)}</span>
          <span className="discount">{discount}% off</span>
        </div>
        <p className="delivery-line"><Truck size={14} />{product.delivery}</p>
        <button className={`add-button ${quantity > 0 ? "added" : ""}`} disabled={unavailable} onClick={() => onAdd(product)}>
          {unavailable ? quantity > 0 ? "Stock limit reached" : "Out of stock" : quantity > 0 ? <><Check size={16} /> Added · {quantity}</> : <>Add to cart <ArrowRight size={15} /></>}
        </button>
      </div>
    </article>
  );
}
