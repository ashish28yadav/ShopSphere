import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight, ArrowUp, ChevronDown, CircleUserRound, MapPin, Menu,
  PackageCheck, Search, ShoppingBag, ShoppingCart, X,
} from "lucide-react";
import { money, ProductCard } from "./components/ProductCard";
import { getApiErrorMessage } from "./api/client";
import { getCategories, getProducts, mapProduct, type CategoryDto } from "./api/services";
import { useAuth } from "./auth/AuthContext";
import { useCart } from "./cart/CartContext";
import type { Product } from "./data/products";
import ProductDetailsPage from "./pages/ProductDetailsPage";
import ProductListingPage from "./pages/ProductListingPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import AuthPage from "./pages/AuthPage";
import OrderHistoryPage from "./pages/OrderHistoryPage";
import AdminPage from "./pages/AdminPage";

const categoryArtwork: Record<string, string> = {
  Electronics: "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=700&q=85",
  Fashion: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=700&q=85",
  Home: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=700&q=85",
  Books: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=700&q=85",
  Accessories: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=700&q=85",
};

function ShopHeader({ cartCount, categories }: { cartCount: number; categories: CategoryDto[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQuery(params.get("search") ?? "");
    setCategory(params.get("category") ?? "");
  }, [location.search]);

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("search", query.trim());
    if (category) params.set("category", category);
    navigate(`/products${params.size ? `?${params.toString()}` : ""}`);
    setMobileMenuOpen(false);
  };

  const browseCategory = (value: string) => {
    setCategory(value);
    navigate(value ? `/products?category=${encodeURIComponent(value)}` : "/products");
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="site-header">
        <div className="header-main page-width">
          <button className="mobile-menu-button" aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMobileMenuOpen((open) => !open)}>{mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}</button>
          <Link className="brand" to="/" aria-label="ShopSphere home"><span className="brand-mark"><ShoppingBag size={21} strokeWidth={2.2} /></span><span>shop<span>sphere</span></span></Link>
          <Link className="delivery-location" to="/checkout" aria-label="Choose a delivery address during checkout"><MapPin size={17} /><span><small>Deliver to</small><strong>Choose address</strong></span></Link>
          <form className="search-form" onSubmit={search} role="search">
            <label className="category-select-wrap"><span className="sr-only">Choose a product category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All departments</option>{categories.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select><ChevronDown size={14} /></label>
            <input aria-label="Search ShopSphere" placeholder="Search for something you love..." value={query} onChange={(event) => setQuery(event.target.value)} />
            <button type="submit" className="search-submit" aria-label="Search"><Search size={19} /></button>
          </form>
          <div className="account-menu">
            <Link className="account-link" to={user ? "/account/orders" : "/login"} aria-label={user ? `Account for ${user.fullName}` : "Sign in"}>
              <span className="account-icon">{user ? user.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() : "?"}</span>
              <span className="account-copy"><small>{user ? `Hello, ${user.fullName.split(" ")[0]}` : "Welcome"}</small><strong>{user?.roles.includes("ADMIN") ? "Admin account" : user ? "Your account" : "Sign in"} <ChevronDown size={12} /></strong></span>
            </Link>
            {user && <div className="account-dropdown"><Link to="/account/orders">Order history</Link>{user.roles.includes("ADMIN") && <Link className="role-label" to="/admin">Administrator workspace</Link>}<button onClick={logout}>Sign out</button></div>}
          </div>
          <Link className="cart-button" to="/cart" aria-label={`Shopping cart, ${cartCount} items`}><span className="cart-icon-wrap"><ShoppingCart size={23} /><span className="cart-count">{cartCount}</span></span><span className="cart-label">Cart</span></Link>
        </div>
        <nav className={`category-nav ${mobileMenuOpen ? "is-open" : ""}`} aria-label="Main categories">
          <div className="page-width category-nav-inner">
            <button className="nav-all" onClick={() => browseCategory("")}><Menu size={16} /> Shop all</button>
            {categories.map((item) => <button key={item.id} className="nav-category" onClick={() => browseCategory(item.name)}>{item.name}</button>)}
            <Link className="nav-offer" to="/products">Discover <span>NEW</span></Link>
            <span className="nav-note"><PackageCheck size={15} /> Free delivery over {money(50)}</span>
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
          <div className="footer-brand"><Link className="brand" to="/"><span className="brand-mark"><ShoppingBag size={21} /></span><span>shop<span>sphere</span></span></Link><p>Good finds for the life you're living.</p></div>
          <div className="footer-column"><strong>Discover</strong><Link to="/products">Shop all</Link><Link to="/products?category=Electronics">Electronics</Link><Link to="/products?category=Home">Home</Link><Link to="/products?category=Books">Books</Link></div>
          <div className="footer-column"><strong>Your ShopSphere</strong><Link to="/account/orders">Order history</Link><Link to="/cart">Shopping cart</Link><Link to="/checkout">Delivery & checkout</Link></div>
          <div className="footer-column"><strong>Shopping information</strong><span>Prices and availability are confirmed by ShopSphere at checkout.</span><span>Secure online payments are processed in Stripe test mode.</span></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} ShopSphere. Good things live here.</span><span className="payment-types">Payments securely processed in Stripe test mode</span><button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Back to top <ArrowUp size={14} /></button></div>
      </div>
    </footer>
  );
}

function ProductSkeleton() {
  return <div className="skeleton-card" aria-hidden="true"><div className="skeleton skeleton-image" /><div className="skeleton-lines"><div className="skeleton skeleton-short" /><div className="skeleton skeleton-title" /><div className="skeleton skeleton-title skeleton-title-short" /><div className="skeleton skeleton-price" /><div className="skeleton skeleton-button" /></div></div>;
}

function ProductSection({ id, title, eyebrow, items, onAdd, cart, loading = false }: { id: string; title: string; eyebrow: string; items: Product[]; onAdd: (product: Product) => void | Promise<void>; cart: Record<number, number>; loading?: boolean }) {
  return (
    <section className="content-section" id={id}>
      <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div><Link className="text-link" to="/products">See all <ArrowRight size={15} /></Link></div>
      {loading ? <div className="product-grid">{Array.from({ length: 4 }, (_, index) => <ProductSkeleton key={index} />)}</div> : <div className="product-grid">{items.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} quantity={cart[product.id]} />)}</div>}
    </section>
  );
}

function HomePage({ categories, categoryError, onRetryCategories, cart, onAdd, recentlyViewed }: { categories: CategoryDto[]; categoryError: string; onRetryCategories: () => void; cart: Record<number, number>; onAdd: (product: Product) => void | Promise<void>; recentlyViewed: Product[] }) {
  const { user } = useAuth();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    getProducts({ size: 100, sortBy: "reviewCount", direction: "desc" })
      .then((page) => { if (active) setItems(page.content.map(mapProduct)); })
      .catch((cause) => { if (active) setError(getApiErrorMessage(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  const deals = [...items].sort((a, b) => (b.originalPrice - b.price) - (a.originalPrice - a.price));
  const categoryPath = (name: string) => {
    const match = categories.find((item) => item.name.toLowerCase() === name.toLowerCase());
    return match ? `/products?category=${encodeURIComponent(match.name)}` : "/products";
  };

  return (
    <main className="market-home">
      <section className="home-campaign page-width" aria-label="ShopSphere home shopping event">
        <img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=90" alt="Warm, modern living room" />
        <div className="campaign-copy"><span className="campaign-tag">THE SHOPSPHERE HOME EDIT</span><h1>HOME SHOPPING SPREE</h1><p>FESTIVE EDITION</p><strong>UP TO 70% OFF</strong><span className="campaign-dates">4<sup>th</sup> – 10<sup>th</sup> September</span><Link to={categoryPath("Home")}>Explore the edit <ArrowRight size={15} /></Link></div>
      </section>
      <div className="home-dashboard page-width">
        <section className="home-dashboard-card welcome-card">
          <div className="welcome-person"><CircleUserRound size={45} strokeWidth={1.5} /><span><strong>{user ? `Hi, ${user.fullName.split(" ")[0]}` : "Welcome to ShopSphere"}</strong><small>{user ? "Your ShopSphere account" : "Sign in for a more personal shop"}</small></span></div>
          <h2>Top links for you</h2>
          <div className="quick-link-grid">
            <Link to="/account/orders"><img src="https://images.unsplash.com/photo-1607082349566-187342175e2f?auto=format&fit=crop&w=300&q=80" alt="" /><span>Your Orders</span></Link>
            <Link to={categoryPath("Electronics")}><img src="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=300&q=80" alt="" /><span>Mobiles & Accessories</span></Link>
            <Link to={categoryPath("Accessories")}><img src="https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=300&q=80" alt="" /><span>Watches</span></Link>
            <Link to={categoryPath("Fashion")}><img src={categoryArtwork.Fashion} alt="" /><span>Fashion</span></Link>
          </div>
        </section>
        <section className="home-dashboard-card feature-card">
          <h2>Up to 70% off | Electronics clearance</h2>
          <Link to={categoryPath("Electronics")} className="feature-image-link"><img src={categoryArtwork.Electronics} alt="Electronics and home technology" /></Link>
          <Link className="home-card-link" to={categoryPath("Electronics")}>See more <ArrowRight size={13} /></Link>
        </section>
        <div className="home-promo-column">
          <section className="home-dashboard-card app-card"><h2>Shop ShopSphere on the go</h2><p>Discover new finds and keep your orders close, wherever you are.</p><Link className="home-card-link" to="/products">Start exploring <ArrowRight size={13} /></Link></section>
          <Link to={categoryPath("Electronics")} className="laptop-promo"><img src="https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=85" alt="Laptop ready for work and play" /><span>TECH THAT MOVES WITH YOU</span><strong>Laptops for every day</strong></Link>
        </div>
        <Link to="/products" className="play-recommendation"><span className="play-eyebrow">SHOPSPHERE PICKS</span><strong>Fresh finds for your next favorite thing</strong><span>Explore customer-loved picks <ArrowRight size={14} /></span></Link>
        <Link to={categoryPath("Home")} className="home-style-promo"><img src={categoryArtwork.Home} alt="Comfortable and considered home decor" /><span>Refresh your home</span><strong>Find your new favorite corner</strong></Link>
      </div>
      <div className="page-width">
        {categoryError && <div className="api-error" role="alert">{categoryError}<button onClick={onRetryCategories}>Try again</button></div>}
        {!categoryError && categories.length === 0 && <p className="api-loading">Loading departments…</p>}
        {error && <div className="api-error" role="alert">{error}<button onClick={() => setRetry((current) => current + 1)}>Try again</button></div>}
        <ProductSection id="deals" title="Today's good finds" eyebrow="A LITTLE SOMETHING EXTRA" items={deals} onAdd={onAdd} cart={cart} loading={loading} />
        <ProductSection id="best-sellers" title="The ones everyone's loving" eyebrow="CUSTOMER FAVORITES" items={items} onAdd={onAdd} cart={cart} loading={loading} />
        <ProductSection id="recommended" title="A few more things you'll love" eyebrow="PICKED FOR YOU" items={[...items].sort((a, b) => b.rating - a.rating)} onAdd={onAdd} cart={cart} loading={loading} />
        {recentlyViewed.length > 0 && <ProductSection id="recently-viewed" title="Back for another look?" eyebrow="RECENTLY VIEWED" items={recentlyViewed} onAdd={onAdd} cart={cart} />}
      </div>
    </main>
  );
}

function NotFound() {
  const navigate = useNavigate();
  return <main className="not-found"><span className="brand-mark"><ShoppingBag size={21} /></span><p className="eyebrow">WE COULDN'T FIND THAT PAGE</p><h1>Looks like this page took a detour.</h1><p>Let's get you back to the good finds.</p><button className="hero-cta" onClick={() => navigate("/")}>Back to ShopSphere <ArrowRight size={16} /></button></main>;
}

function RequireAuth({ children, roles }: { children: JSX.Element; roles?: string[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <main className="page-width api-loading" role="status">Checking your sign-in…</main>;
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`} replace />;
  if (roles && !roles.some((role) => user.roles.includes(role))) return <main className="page-width product-not-found"><p className="eyebrow">ACCESS RESTRICTED</p><h1>You don't have access to this area.</h1><Link className="hero-cta" to="/">Return to ShopSphere</Link></main>;
  return children;
}

export default function App() {
  const { user } = useAuth();
  const { cart, summary, loading: cartLoading, error: cartError, add, changeQuantity, remove, clear, dismissError } = useCart();
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [categoryError, setCategoryError] = useState("");
  const [categoryRetry, setCategoryRetry] = useState(0);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const location = useLocation();
  const cartCount = summary.itemCount;
  const isAdminRoute = location.pathname.startsWith("/admin");
  const recordRecentlyViewed = useCallback((product: Product) => {
    setRecentlyViewed((current) => [product, ...current.filter((item) => item.id !== product.id)].slice(0, 4));
  }, []);

  useEffect(() => {
    let active = true;
    getCategories().then((items) => { if (active) { setCategories(items); setCategoryError(""); } })
      .catch((cause) => { if (active) setCategoryError(getApiErrorMessage(cause)); });
    return () => { active = false; };
  }, [categoryRetry]);

  return (
    <div className={`site-shell ${isAdminRoute ? "admin-site-shell" : ""}`}>
      {!isAdminRoute && <ShopHeader cartCount={cartCount} categories={categories} />}
      {!isAdminRoute && cartError && <div className="cart-storage-warning" role="alert">{cartError}<button onClick={dismissError} aria-label="Dismiss cart error">×</button></div>}
      {!isAdminRoute && cartLoading && location.pathname !== "/checkout" && <div className="cart-loading-bar" role="status">Syncing your cart…</div>}
      <Routes>
        <Route path="/" element={<HomePage categories={categories} categoryError={categoryError} onRetryCategories={() => setCategoryRetry((current) => current + 1)} cart={cart} onAdd={add} recentlyViewed={recentlyViewed} />} />
        <Route path="/products" element={<ProductListingPage cart={cart} onAdd={add} categories={categories} />} />
        <Route path="/products/:id" element={<ProductDetailsPage cart={cart} onAdd={add} onViewed={recordRecentlyViewed} />} />
        <Route path="/cart" element={<CartPage summary={summary} loading={cartLoading} onChangeQuantity={changeQuantity} onRemove={remove} />} />
        <Route path="/checkout" element={<RequireAuth><CheckoutPage summary={summary} loading={cartLoading} onConfirm={clear} /></RequireAuth>} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/account/orders" element={<RequireAuth><OrderHistoryPage /></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth roles={["ADMIN"]}><AdminPage /></RequireAuth>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!isAdminRoute && <ShopFooter />}
      <div className="sr-only" aria-live="polite">{user ? `${cartCount} items in your cart` : "Your cart is ready"}</div>
    </div>
  );
}
