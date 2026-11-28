import { useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Minus, Plus, ShieldCheck, Truck } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ProductCard, money } from "../components/ProductCard";
import { products, type Product } from "../data/products";

export default function ProductDetailsPage({
  onAdd,
  onBuyNow,
  cart,
}: {
  onAdd: (product: Product, quantity?: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  cart: Record<number, number>;
}) {
  const { id } = useParams();
  const product = products.find((item) => item.id === Number(id));
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [id]);

  if (!product) {
    return (
      <main className="page-width product-not-found">
        <p className="eyebrow">THAT GOOD FIND ISN'T HERE</p>
        <h1>We couldn't find this product.</h1>
        <Link className="hero-cta" to="/products">Browse all finds <ChevronRight size={16} /></Link>
      </main>
    );
  }

  const images = product.images?.length ? product.images : [product.image];
  const stock = product.stock ?? 0;
  const remainingStock = Math.max(0, stock - (cart[product.id] ?? 0));
  const discount = Math.round((1 - product.price / product.originalPrice) * 100);
  const similarProducts = products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4);
  const add = (buyNow = false) => {
    if (buyNow) onBuyNow(product, quantity);
    else onAdd(product, quantity);
    setAdded(true);
  };

  return (
    <main className="page-width details-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/products">Shop all</Link><span>/</span><Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link><span>/</span><span>{product.title}</span></nav>
      <button className="back-to-results" onClick={() => navigate(-1)}><ArrowLeft size={15} /> Back to your finds</button>
      <section className="product-detail-layout">
        <div className="gallery-column">
          <div className="product-gallery-main">
            {imageFailed ? <div className="image-fallback"><span>Image unavailable</span></div> : <img src={images[selectedImage]} alt={`${product.title} view ${selectedImage + 1}`} onError={() => setImageFailed(true)} />}
            {product.badge && <span className="product-badge">{product.badge}</span>}
          </div>
          <div className="gallery-thumbnails" aria-label="Product images">
            {images.map((image, index) => <button key={image} className={selectedImage === index ? "active" : ""} onClick={() => { setSelectedImage(index); setImageFailed(false); }} aria-label={`Show product image ${index + 1}`} aria-pressed={selectedImage === index}><img src={image} alt="" /></button>)}
          </div>
        </div>
        <div className="product-detail-copy">
          <p className="product-detail-brand">{product.brand ?? product.category}</p>
          <h1>{product.title}</h1>
          <a className="detail-rating" href="#customer-reviews"><span className="stars">{"★".repeat(Math.round(product.rating))}<span className="muted-stars">{"☆".repeat(5 - Math.round(product.rating))}</span></span><strong>{product.rating.toFixed(1)}</strong><span>{product.reviewCount.toLocaleString()} ratings</span><ChevronRight size={14} /></a>
          <div className="detail-price-block"><div className="detail-price-row"><span className="detail-price">{money(product.price)}</span><span className="detail-discount">{discount}% off</span></div><p>Was <span className="original-price">{money(product.originalPrice)}</span> <span className="tax-note">Inclusive of applicable taxes</span></p></div>
          <p className="product-description">{product.description ?? `A considered ${product.category.toLowerCase()} find made for everyday living. Thoughtful materials and useful details make this a favorite you'll reach for again and again.`}</p>
          <div className={`stock-status ${remainingStock > 0 ? "in-stock" : "out-of-stock"}`}>{stock === 0 ? <>Currently unavailable</> : remainingStock > 0 ? <><Check size={16} /> In stock {remainingStock < 10 && <span>— only {remainingStock} left</span>}</> : <>You've added all available stock to your cart</>}</div>
          <div className="detail-delivery"><Truck size={17} /><div><strong>{product.delivery}</strong><span>Order within the next few hours for the earliest delivery.</span></div></div>
          <div className="quantity-row"><label htmlFor="detail-quantity">Quantity</label><div className="detail-quantity"><button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((current) => Math.max(1, current - 1))}><Minus size={14} /></button><input id="detail-quantity" type="number" min="1" max={remainingStock || undefined} value={quantity} onChange={(event) => { const value = Number(event.target.value); if (Number.isInteger(value) && value >= 1 && value <= remainingStock) setQuantity(value); }} /><button aria-label="Increase quantity" disabled={remainingStock === 0 || quantity >= remainingStock} onClick={() => setQuantity((current) => current + 1)}><Plus size={14} /></button></div></div>
          {quantity > remainingStock && remainingStock > 0 && <p className="stock-warning">Only {remainingStock} more available. Adjust your quantity to continue.</p>}
          <div className="purchase-actions"><button className="add-button" disabled={stock === 0 || quantity > remainingStock} onClick={() => add()}>{added ? <><Check size={16} /> Added to cart</> : <>Add to cart <ChevronRight size={16} /></>}</button><button className="buy-now-button" disabled={stock === 0 || quantity > remainingStock} onClick={() => add(true)}>Buy now <ChevronRight size={16} /></button></div>
          <div className="detail-assurance"><span><ShieldCheck size={16} />Secure payments</span><span><Truck size={16} />Easy 30-day returns</span></div>
          <div className="product-meta"><div><span>Brand</span><strong>{product.brand ?? product.category}</strong></div><div><span>Category</span><Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link></div><div><span>Availability</span><strong>{stock > 0 ? "In stock" : "Sold out"}</strong></div></div>
        </div>
      </section>
      <section className="details-description">
        <p className="eyebrow">THE GOOD DETAILS</p><h2>Made for the everyday.</h2><p>{product.description ?? `A considered ${product.category.toLowerCase()} find made for everyday living. Thoughtful materials and useful details make this a favorite you'll reach for again and again.`}</p>
        <ul><li>Thoughtful materials, selected for everyday use</li><li>Designed to feel at home in your daily routine</li><li>Backed by our 30-day easy return promise</li></ul>
      </section>
      <section className="review-section" id="customer-reviews">
        <div className="review-header"><div><p className="eyebrow">NOTES FROM THE COMMUNITY</p><h2>Customer reviews</h2></div><a className="text-link" href="#customer-reviews">See all {product.reviewCount.toLocaleString()} reviews <ChevronRight size={15} /></a></div>
        <div className="review-summary"><div className="review-score"><strong>{product.rating.toFixed(1)}</strong><span className="stars">{"★".repeat(Math.round(product.rating))}<span className="muted-stars">{"☆".repeat(5 - Math.round(product.rating))}</span></span><small>Based on {product.reviewCount.toLocaleString()} ratings</small></div><div className="review-bars">{[5, 4, 3, 2, 1].map((rating) => <div key={rating}><span>{rating} stars</span><span className="review-bar"><i style={{ width: `${rating === 5 ? 66 : rating === 4 ? 23 : rating === 3 ? 8 : 2}%` }} /></span><span>{rating === 5 ? "66%" : rating === 4 ? "23%" : rating === 3 ? "8%" : "2%"}</span></div>)}</div></div>
        <div className="reviews-grid">{(product.reviews ?? []).map((review) => <article className="review-card" key={review.id}><div className="review-byline"><span className="review-avatar">{review.author.charAt(0)}</span><div><strong>{review.author}</strong><small>{review.date}</small></div></div><div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}<span className="muted-stars">{"☆".repeat(5 - review.rating)}</span></div><h3>{review.title}</h3><p>{review.body}</p>{review.verified && <span className="verified-review"><Check size={12} /> Verified purchase</span>}</article>)}</div>
      </section>
      {similarProducts.length > 0 && <section className="content-section related-products"><div className="section-heading"><div><p className="eyebrow">MORE GOOD THINGS</p><h2>More from {product.category}</h2></div><Link className="text-link" to={`/products?category=${encodeURIComponent(product.category)}`}>Shop {product.category} <ChevronRight size={15} /></Link></div><div className="product-grid">{similarProducts.map((item) => <ProductCard key={item.id} product={item} onAdd={onAdd} />)}</div></section>}
    </main>
  );
}
