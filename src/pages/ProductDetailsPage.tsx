import { useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Minus, Plus, ShieldCheck, Truck } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/client";
import { getProduct, getProducts, getReviews, mapProduct, type ProductDetailDto } from "../api/services";
import { ProductCard, money } from "../components/ProductCard";
import type { Product } from "../data/products";

export default function ProductDetailsPage({
  onAdd,
  onViewed,
  cart,
}: {
  onAdd: (product: Product, quantity?: number) => Promise<void>;
  onViewed: (product: Product) => void;
  cart: Record<number, number>;
}) {
  const { id } = useParams();
  const productId = Number(id);
  const [detail, setDetail] = useState<ProductDetailDto | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Product["reviews"]>([]);
  const [reviewsError, setReviewsError] = useState("");
  const [relatedError, setRelatedError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [actionError, setActionError] = useState("");
  const [detailRetry, setDetailRetry] = useState(0);
  const [reviewsRetry, setReviewsRetry] = useState(0);
  const [relatedRetry, setRelatedRetry] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setSelectedImage(0);
    setQuantity(1);
    setAdded(false);
    let active = true;
    setLoading(true);
    setError("");
    setReviewsError("");
    setRelatedError("");
    setDetail(null);
    setReviews([]);
    setRelated([]);
    getProduct(productId)
      .then((product) => {
        if (!active) return;
        setDetail(product);
        onViewed(mapProduct(product));
        setLoading(false);
      })
      .catch((cause) => { if (active) setError(getApiErrorMessage(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [detailRetry, onViewed, productId]);

  useEffect(() => {
    if (!detail) return;
    let active = true;
    setReviewsError("");
    getReviews(detail.id)
      .then((productReviews) => { if (active) setReviews(productReviews); })
      .catch((cause) => { if (active) setReviewsError(getApiErrorMessage(cause)); });
    return () => { active = false; };
  }, [detail, reviewsRetry]);

  useEffect(() => {
    if (!detail) return;
    let active = true;
    setRelatedError("");
    getProducts({ categoryId: detail.categoryId, page: 0, size: 5 })
      .then((relatedProducts) => {
        if (active) setRelated(relatedProducts.content.filter((item) => item.id !== detail.id).slice(0, 4).map(mapProduct));
      })
      .catch((cause) => { if (active) setRelatedError(getApiErrorMessage(cause)); });
    return () => { active = false; };
  }, [detail, relatedRetry]);

  if (loading) return <main className="page-width api-loading" role="status">Loading product details…</main>;
  if (error || !detail) {
    return <main className="page-width product-not-found"><p className="api-error" role="alert">{error || "Product not found."}</p>{error && <button className="text-link" onClick={() => setDetailRetry((retry) => retry + 1)}>Try again</button>}<Link className="hero-cta" to="/products">Browse all finds <ChevronRight size={16} /></Link></main>;
  }

  const product = mapProduct(detail);
  product.reviews = reviews;
  const images = detail.images.length ? detail.images.map((image) => image.url) : [detail.image ?? ""];
  const stock = detail.stockQuantity;
  const remainingStock = Math.max(0, stock - (cart[product.id] ?? 0));
  const discount = detail.originalPrice > 0 ? Math.round((1 - detail.price / detail.originalPrice) * 100) : 0;
  const add = async (buyNow = false) => {
    setActionError("");
    try {
      await onAdd(product, quantity);
      setAdded(true);
      if (buyNow) navigate("/checkout");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "The item could not be added to your cart.");
    }
  };
  const rating = Number(detail.rating);

  return (
    <main className="page-width details-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/products">Shop all</Link><span>/</span><Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link><span>/</span><span>{product.title}</span></nav>
      <button className="back-to-results" onClick={() => navigate(-1)}><ArrowLeft size={15} /> Back to your finds</button>
      <section className="product-detail-layout">
        <div className="gallery-column">
          <div className="product-gallery-main">{imageFailed || !images[selectedImage] ? <div className="image-fallback"><span>Image unavailable</span></div> : <img src={images[selectedImage]} alt={`${product.title} view ${selectedImage + 1}`} onError={() => setImageFailed(true)} />}</div>
          <div className="gallery-thumbnails" aria-label="Product images">{images.map((image, index) => <button key={`${image}-${index}`} className={selectedImage === index ? "active" : ""} onClick={() => { setSelectedImage(index); setImageFailed(false); }} aria-label={`Show product image ${index + 1}`} aria-pressed={selectedImage === index}><img src={image} alt="" /></button>)}</div>
        </div>
        <div className="product-detail-copy">
          <p className="product-detail-brand">{product.brand ?? product.category}</p><h1>{product.title}</h1>
          <a className="detail-rating" href="#customer-reviews"><span className="stars">{"★".repeat(Math.round(rating))}<span className="muted-stars">{"☆".repeat(5 - Math.round(rating))}</span></span><strong>{rating.toFixed(1)}</strong><span>{detail.reviewCount.toLocaleString()} ratings</span><ChevronRight size={14} /></a>
          <div className="detail-price-block"><div className="detail-price-row"><span className="detail-price">{money(detail.price)}</span>{discount > 0 && <span className="detail-discount">{discount}% off</span>}</div><p>Was <span className="original-price">{money(detail.originalPrice)}</span></p></div>
          <p className="product-description">{detail.description}</p>
          <div className={`stock-status ${remainingStock > 0 ? "in-stock" : "out-of-stock"}`}>{stock === 0 ? "Currently unavailable" : remainingStock > 0 ? <><Check size={16} /> In stock {remainingStock < 10 && <span>— only {remainingStock} left</span>}</> : "You've added all available stock to your cart"}</div>
          <div className="detail-delivery"><Truck size={17} /><div><strong>Delivery estimate confirmed at checkout</strong><span>Delivery options are verified when your order is placed.</span></div></div>
          <div className="quantity-row"><label htmlFor="detail-quantity">Quantity</label><div className="detail-quantity"><button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((current) => Math.max(1, current - 1))}><Minus size={14} /></button><input id="detail-quantity" type="number" min="1" max={remainingStock || undefined} value={quantity} onChange={(event) => { const value = Number(event.target.value); if (Number.isInteger(value) && value >= 1 && value <= remainingStock) setQuantity(value); }} /><button aria-label="Increase quantity" disabled={remainingStock === 0 || quantity >= remainingStock} onClick={() => setQuantity((current) => current + 1)}><Plus size={14} /></button></div></div>
          {actionError && <p className="api-error" role="alert">{actionError}</p>}
          <div className="purchase-actions"><button className="add-button" disabled={stock === 0 || quantity > remainingStock} onClick={() => void add()}>{added ? <><Check size={16} /> Added to cart</> : <>Add to cart <ChevronRight size={16} /></>}</button><button className="buy-now-button" disabled={stock === 0 || quantity > remainingStock} onClick={() => void add(true)}>Buy now <ChevronRight size={16} /></button></div>
          <div className="detail-assurance"><span><ShieldCheck size={16} />Stripe test payments</span><span><Truck size={16} />Delivery confirmed at checkout</span></div>
          <div className="product-meta"><div><span>Brand</span><strong>{product.brand ?? product.category}</strong></div><div><span>Category</span><Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link></div><div><span>Availability</span><strong>{stock > 0 ? "In stock" : "Sold out"}</strong></div></div>
        </div>
      </section>
      <section className="details-description"><p className="eyebrow">THE GOOD DETAILS</p><h2>Made for the everyday.</h2><p>{detail.description}</p></section>
      <section className="review-section" id="customer-reviews">
        <div className="review-header"><div><p className="eyebrow">NOTES FROM THE COMMUNITY</p><h2>Customer reviews</h2></div><a className="text-link" href="#customer-reviews">See all {detail.reviewCount.toLocaleString()} reviews <ChevronRight size={15} /></a></div>
        <div className="review-summary"><div className="review-score"><strong>{rating.toFixed(1)}</strong><span className="stars">{"★".repeat(Math.round(rating))}<span className="muted-stars">{"☆".repeat(5 - Math.round(rating))}</span></span><small>Based on {detail.reviewCount.toLocaleString()} ratings</small></div></div>
        {reviewsError ? <div className="api-error" role="alert">Customer reviews could not be loaded. {reviewsError}<button onClick={() => setReviewsRetry((retry) => retry + 1)}>Retry reviews</button></div> :
          reviews?.length ? <div className="reviews-grid">{reviews.map((review) => <article className="review-card" key={review.id}><div className="review-byline"><span className="review-avatar">{review.author.charAt(0)}</span><div><strong>{review.author}</strong><small>{review.date}</small></div></div><div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}<span className="muted-stars">{"☆".repeat(5 - review.rating)}</span></div><h3>{review.title}</h3><p>{review.body}</p>{review.verified && <span className="verified-review"><Check size={12} /> Verified purchase</span>}</article>)}</div> : <div className="empty-state"><p>No written reviews yet. Product rating information is updated by ShopSphere.</p></div>}
      </section>
      {relatedError && <div className="api-error" role="alert">Related products could not be loaded. {relatedError}<button onClick={() => setRelatedRetry((retry) => retry + 1)}>Retry recommendations</button></div>}
      {related.length > 0 && <section className="content-section related-products"><div className="section-heading"><div><p className="eyebrow">MORE GOOD THINGS</p><h2>More from {product.category}</h2></div><Link className="text-link" to={`/products?category=${encodeURIComponent(product.category)}`}>Shop {product.category} <ChevronRight size={15} /></Link></div><div className="product-grid">{related.map((item) => <ProductCard key={item.id} product={item} onAdd={(selected) => void onAdd(selected).catch((cause) => setActionError(getApiErrorMessage(cause)))} quantity={cart[item.id]} />)}</div></section>}
    </main>
  );
}
