import { useEffect, useState, type FormEvent } from "react";
import { Link, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Menu,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { ProductCard } from "./components/ProductCard";
import { categories, products, type Product } from "./data/products";
import { loadSavedCart, type Cart } from "./data/cart-pricing";
import ProductDetailsPage from "./pages/ProductDetailsPage";
import ProductListingPage from "./pages/ProductListingPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";

function ShopHeader({ cartCount }: { cartCount: number }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All departments");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQuery(params.get("search") ?? "");
    setCategory(params.get("category") ?? "All departments");
  }, [location.search]);

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("search", query.trim());
    if (category !== "All departments") params.set("category", category);
    navigate(`/products${params.size ? `?${params.toString()}` : ""}`);
    setMobileMenuOpen(false);
  };

  const browseCategory = (value: string) => {
    setCategory(value);
    navigate(value === "All departments" ? "/products" : `/products?category=${encodeURIComponent(value)}`);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <div className="announcement"><Sparkles size={14} /><span>A little something extra: enjoy 15% off your first order</span><Link to="/products">Explore the offer <ArrowRight size={13} /></Link></div>
      <header className="site-header">
        <div className="header-main page-width">
          <button className="mobile-menu-button" aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMobileMenuOpen((open) => !open)}>{mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}</button>
          <Link className="brand" to="/" aria-label="ShopSphere home"><span className="brand-mark"><ShoppingBag size={21} strokeWidth={2.2} /></span><span>shop<span>sphere</span></span></Link>
          <form className="search-form" onSubmit={search} role="search">
            <label className="category-select-wrap"><span className="sr-only">Choose a product category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option>All departments</option>{categories.map((item) => <option key={item.name}>{item.name}</option>)}</select><ChevronDown size={14} /></label>
            <input aria-label="Search ShopSphere" placeholder="Search for something you love..." value={query} onChange={(event) => setQuery(event.target.value)} />
            <button type="submit" className="search-submit" aria-label="Search"><Search size={19} /></button>
          </form>
          <button className="account-link" onClick={() => document.getElementById("account-note")?.scrollIntoView({ behavior: "smooth" })}><span className="account-icon">JD</span><span className="account-copy"><small>Hello, Jordan</small><strong>Your account <ChevronDown size={12} /></strong></span></button>
          <Link className="cart-button" to="/cart" aria-label={`Shopping cart, ${cartCount} items`}><span className="cart-icon-wrap"><ShoppingCart size={23} /><span className="cart-count">{cartCount}</span></span><span className="cart-label">Cart</span></Link>
        </div>
        <nav className={`category-nav ${mobileMenuOpen ? "is-open" : ""}`} aria-label="Main categories">
          <div className="page-width category-nav-inner">
            <button className="nav-all" onClick={() => browseCategory("All departments")}><Menu size={16} /> Shop all</button>
            {categories.map((item) => <button key={item.name} className="nav-category" onClick={() => browseCategory(item.name)}>{item.name}</button>)}
            <Link className="nav-offer" to="/products">Offers <span>NEW</span></Link>
            <span className="nav-note"><PackageCheck size={15} /> Free delivery over $50</span>
          </div>
        </nav>
      </header>
    </>
  );
}

function ShopFooter() {
  return (
    <footer className="site-footer">
      <div className="page-width">
        <div className="footer-main">
          <div className="footer-brand"><Link className="brand" to="/"><span className="brand-mark"><ShoppingBag size={21} /></span><span>shop<span>sphere</span></span></Link><p>Good finds for the life you're living.</p><div className="footer-socials"><a href="#footer" aria-label="Instagram">ig</a><a href="#footer" aria-label="Pinterest">p</a><a href="#footer" aria-label="Facebook">f</a></div></div>
          <div className="footer-column"><strong>Discover</strong><Link to="/products">Shop all</Link><Link to="/products">Today's deals</Link><Link to="/products">Bestsellers</Link><a href="#recommended">Our story</a></div>
          <div className="footer-column"><strong>Here to help</strong><a href="#account-note">Your account</a><a href="#footer">Orders & delivery</a><a href="#footer">Returns & refunds</a><a href="#footer">Contact us</a></div>
          <div className="footer-column"><strong>The fine print</strong><a href="#footer">Privacy policy</a><a href="#footer">Terms of service</a><a href="#footer">Accessibility</a><a href="#footer">Cookie preferences</a></div>
        </div>
        <div className="footer-bottom"><span>© 2025 ShopSphere. Good things live here.</span><span className="payment-types">VISA　·　mastercard　·　AMEX　·　PayPal</span><a href="#top" onClick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Back to top <ArrowUp size={14} /></a></div>
      </div>
    </footer>
  );
}

function ProductSkeleton() {
  return <div className="skeleton-card" aria-hidden="true"><div className="skeleton skeleton-image" /><div className="skeleton-lines"><div className="skeleton skeleton-short" /><div className="skeleton skeleton-title" /><div className="skeleton skeleton-title skeleton-title-short" /><div className="skeleton skeleton-price" /><div className="skeleton skeleton-button" /></div></div>;
}

function ProductSection({ id, title, eyebrow, items, onAdd, cart, loading = false }: { id: string; title: string; eyebrow: string; items: Product[]; onAdd: (product: Product) => void; cart: Cart; loading?: boolean }) {
  return (
    <section className="content-section" id={id}>
      <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div><Link className="text-link" to="/products">See all <ArrowRight size={15} /></Link></div>
      {loading ? <div className="product-grid">{Array.from({ length: 4 }, (_, index) => <ProductSkeleton key={index} />)}</div> : <div className="product-grid">{items.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} quantity={cart[product.id]} />)}</div>}
    </section>
  );
}

function HomePage({ cart, onAdd, recentlyViewed }: { cart: Cart; onAdd: (product: Product) => void; recentlyViewed: Product[] }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 500);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <main>
      <div className="page-width">
        <section className="hero" aria-label="ShopSphere everyday edit">
          <div className="hero-copy"><p className="hero-kicker"><span /> THE EVERYDAY EDIT</p><h1>Good finds.<br />Better <em>everydays.</em></h1><p className="hero-description">Thoughtful picks for the way you live, work, and unwind. A few new favorites are waiting.</p><Link className="hero-cta" to="/products">Explore the collection <ArrowRight size={17} /></Link><div className="hero-proof"><span className="proof-stars">★★★★★</span> Loved by 40,000+ curious shoppers</div></div>
          <div className="hero-photo"><img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1500&q=90" alt="Calm, sunlit living room with considered home details" /><div className="hero-caption"><span>THE SLOW HOME COLLECTION</span><strong>Make space for the good stuff.</strong><Link to="/products?category=Home" aria-label="Explore the home collection"><ArrowRight size={16} /></Link></div></div>
          <div className="hero-pagination"><button aria-label="Previous slide"><ChevronLeft size={16} /></button><span>01 <i /> 03</span><button aria-label="Next slide"><ChevronRight size={16} /></button></div>
        </section>
        <div className="service-strip" aria-label="ShopSphere services"><div><Truck size={18} /><span><strong>Free delivery</strong><small>On orders over $50</small></span></div><div><ShieldCheck size={18} /><span><strong>Easy, happy returns</strong><small>30 days to decide</small></span></div><div><Headphones size={18} /><span><strong>Here to help</strong><small>Real people, real support</small></span></div></div>
        <section className="content-section category-section" id="categories"><div className="section-heading"><div><p className="eyebrow">A WORLD OF GOOD THINGS</p><h2>Find your kind of thing</h2></div><Link className="text-link" to="/products">Browse everything <ArrowRight size={15} /></Link></div><div className="category-grid">{categories.map((category, index) => <button className={`category-card category-card-${index + 1}`} key={category.name} onClick={() => navigate(`/products?category=${encodeURIComponent(category.name)}`)}><img src={category.image} alt="" loading="lazy" /><span className="category-overlay" /><span className="category-card-copy"><strong>{category.name}</strong><small>{category.description}</small></span><span className="category-arrow"><ArrowUp size={15} /></span></button>)}</div></section>
        <ProductSection id="deals" title="Today's good deals" eyebrow="A LITTLE SOMETHING EXTRA" items={[...products].sort((a, b) => (b.originalPrice - b.price) - (a.originalPrice - a.price))} onAdd={onAdd} cart={cart} loading={loading} />
        <ProductSection id="best-sellers" title="The ones everyone's loving" eyebrow="CUSTOMER FAVORITES" items={[...products].sort((a, b) => b.reviewCount - a.reviewCount)} onAdd={onAdd} cart={cart} loading={loading} />
        <section className="editorial-banner"><div className="editorial-icon"><Sparkles size={22} /></div><div><p className="eyebrow">A BETTER KIND OF BROWSE</p><h2>Good things, picked with you in mind.</h2><p>Meet the small makers, smart essentials, and daily upgrades worth making room for.</p></div><Link to="/products">Meet your next favorite <ArrowRight size={16} /></Link></section>
        <ProductSection id="recommended" title="A few more things you'll love" eyebrow="PICKED FOR YOU" items={[...products].sort((a, b) => b.rating - a.rating)} onAdd={onAdd} cart={cart} loading={loading} />
        {recentlyViewed.length > 0 && <ProductSection id="recently-viewed" title="Back for another look?" eyebrow="RECENTLY VIEWED" items={recentlyViewed} onAdd={onAdd} cart={cart} />}
        <section className="newsletter" id="account-note"><div><p className="eyebrow">THE GOOD THINGS LETTER</p><h2>A little inspiration in your inbox.</h2><p>Fresh finds, thoughtful stories, and 15% off your first order.</p></div><form onSubmit={(event) => event.preventDefault()}><label className="sr-only" htmlFor="newsletter-email">Your email address</label><input id="newsletter-email" type="email" placeholder="Your email address" /><button type="submit">Count me in <ArrowRight size={15} /></button></form></section>
      </div>
    </main>
  );
}

function NotFound() {
  const navigate = useNavigate();
  return <main className="not-found"><span className="brand-mark"><ShoppingBag size={21} /></span><p className="eyebrow">WE COULDN'T FIND THAT PAGE</p><h1>Looks like this page took a detour.</h1><p>Let's get you back to the good finds.</p><button className="hero-cta" onClick={() => navigate("/")}>Back to ShopSphere <ArrowRight size={16} /></button></main>;
}

export default function App() {
  const [cart, setCart] = useState<Cart>({});
  const [cartReady, setCartReady] = useState(false);
  const [cartStorageError, setCartStorageError] = useState("");
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<number[]>([]);
  const location = useLocation();
  const navigate = useNavigate();
  const cartCount = Object.values(cart).reduce((total, count) => total + count, 0);
  useEffect(() => {
    try {
      const savedCart = loadSavedCart(window.localStorage);
      const knownProductIds = new Set(products.map((product) => product.id));
      for (const [productId, quantity] of Object.entries(savedCart)) {
        const product = products.find((item) => item.id === Number(productId));
        if (!knownProductIds.has(Number(productId)) || (product?.stock !== undefined && quantity > product.stock)) {
          throw new Error("Saved cart includes a product or quantity that is no longer available.");
        }
      }
      setCart(savedCart);
    } catch (error) {
      console.error("Could not restore the saved ShopSphere cart.", error);
      setCartStorageError("We couldn't restore your saved cart. It has been cleared; you can add items again.");
      setCart({});
    } finally {
      setCartReady(true);
    }
  }, []);
  useEffect(() => {
    if (!cartReady) return;
    try {
      window.localStorage.setItem("shopsphere-cart", JSON.stringify(cart));
    } catch (error) {
      console.error("Could not save the ShopSphere cart.", error);
      setCartStorageError("Your browser couldn't save cart changes. This cart may not survive a page refresh.");
    }
  }, [cart, cartReady]);
  const addToCart = (product: Product, quantity = 1) => setCart((current) => {
    const nextQuantity = (current[product.id] ?? 0) + quantity;
    if (product.stock !== undefined && nextQuantity > product.stock) return current;
    return { ...current, [product.id]: nextQuantity };
  });
  const changeCartQuantity = (productId: number, quantity: number) => {
    const product = products.find((item) => item.id === productId);
    if (!product) {
      setCartStorageError("We couldn't update an item in your cart. Please remove it and try again.");
      return;
    }
    setCart((current) => {
      const next = { ...current };
      if (quantity <= 0) delete next[productId];
      else if (quantity <= (product.stock ?? Number.POSITIVE_INFINITY)) next[productId] = quantity;
      return next;
    });
  };
  const removeFromCart = (productId: number) => {
    setCart((current) => {
      const next = { ...current };
      delete next[productId];
      return next;
    });
  };
  useEffect(() => {
    const productId = Number(location.pathname.match(/^\/products\/(\d+)$/)?.[1]);
    if (productId && products.some((product) => product.id === productId)) {
      setRecentlyViewedIds((current) => [productId, ...current.filter((id) => id !== productId)].slice(0, 4));
    }
  }, [location.pathname]);
  const recentlyViewed = recentlyViewedIds.map((id) => products.find((product) => product.id === id)).filter((product): product is Product => Boolean(product));

  return (
    <div className="site-shell">
      <ShopHeader cartCount={cartCount} />
      {cartStorageError && <div className="cart-storage-warning" role="alert">{cartStorageError}<button onClick={() => setCartStorageError("")} aria-label="Dismiss cart storage warning">×</button></div>}
      <Routes>
        <Route path="/" element={<HomePage cart={cart} onAdd={addToCart} recentlyViewed={recentlyViewed} />} />
        <Route path="/products" element={<ProductListingPage cart={cart} onAdd={addToCart} />} />
        <Route path="/products/:id" element={<ProductDetailsPage cart={cart} onAdd={addToCart} onBuyNow={(product, quantity) => { addToCart(product, quantity); navigate("/checkout"); }} />} />
        <Route path="/cart" element={<CartPage cart={cart} onChangeQuantity={changeCartQuantity} onRemove={removeFromCart} />} />
        <Route path="/checkout" element={<CheckoutPage cart={cart} onConfirm={() => setCart({})} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ShopFooter />
      <div className="sr-only" aria-live="polite">{cartCount ? `${cartCount} items in your cart` : "Your cart is empty"}</div>
    </div>
  );
}
