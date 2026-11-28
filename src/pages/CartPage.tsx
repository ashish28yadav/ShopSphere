import { ArrowRight, ArrowUpRight, LockKeyhole, ShoppingBag, Tag, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import CartLineItem from "../components/CartLineItem";
import { money } from "../components/ProductCard";
import { getCartPriceSummary, type Cart } from "../data/cart-pricing";
import { products } from "../data/products";

export default function CartPage({
  cart,
  onChangeQuantity,
  onRemove,
}: {
  cart: Cart;
  onChangeQuantity: (productId: number, quantity: number) => void;
  onRemove: (productId: number) => void;
}) {
  const summary = getCartPriceSummary(cart, products);

  if (summary.itemCount === 0) {
    return (
      <main className="page-width cart-page">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Your cart</span></nav>
        <section className="cart-empty-page">
          <span className="empty-cart-icon"><ShoppingBag size={29} /></span>
          <p className="eyebrow">YOUR GOOD FINDS</p>
          <h1>Your cart is ready for something lovely.</h1>
          <p>Browse thoughtful picks for your home, your everyday, and everything in between.</p>
          <Link className="hero-cta" to="/products">Explore ShopSphere <ArrowRight size={16} /></Link>
        </section>
      </main>
    );
  }

  return (
    <main className="page-width cart-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Your cart</span></nav>
      <div className="cart-page-heading">
        <div><p className="eyebrow">A GOOD PLACE TO PAUSE</p><h1>Your shopping cart <span>({summary.itemCount} {summary.itemCount === 1 ? "item" : "items"})</span></h1></div>
        <Link className="continue-shopping" to="/products">Continue shopping <ArrowUpRight size={14} /></Link>
      </div>
      {summary.amountUntilFreeDelivery > 0 ? (
        <div className="free-delivery-progress"><Truck size={17} /><span>Add <strong>{money(summary.amountUntilFreeDelivery)}</strong> more for free delivery.</span><div><i style={{ width: `${Math.min(100, (summary.subtotal / summary.freeDeliveryThreshold) * 100)}%` }} /></div></div>
      ) : (
        <div className="free-delivery-progress success"><Truck size={17} /><span>You've unlocked free delivery. Nice find!</span><div><i style={{ width: "100%" }} /></div></div>
      )}
      <div className="cart-page-layout">
        <section className="cart-products-list" aria-label="Items in your cart">
          <div className="cart-list-header"><span>Product</span><span>Estimated price</span></div>
          {summary.lines.map((line) => <CartLineItem key={line.product.id} line={line} onChangeQuantity={onChangeQuantity} onRemove={onRemove} />)}
          <Link className="cart-continue-link" to="/products"><ArrowRight size={14} /> Keep discovering</Link>
        </section>
        <aside className="cart-order-summary">
          <p className="eyebrow">A QUICK CHECK-IN</p>
          <h2>Order summary</h2>
          <div className="price-breakdown">
            <div><span>Items ({summary.itemCount})</span><span>{money(summary.originalSubtotal)}</span></div>
            <div className="savings-row"><span><Tag size={13} /> Product savings</span><span>−{money(summary.productSavings)}</span></div>
            <div><span>Subtotal after savings</span><span>{money(summary.subtotal)}</span></div>
            <div><span>Delivery</span><span>{summary.delivery === 0 ? <strong className="free-label">FREE</strong> : money(summary.delivery)}</span></div>
            <div className="estimated-total"><strong>Estimated total</strong><strong>{money(summary.total)}</strong></div>
          </div>
          <p className="estimate-note">This is an estimate based on mock catalog pricing. Final prices, discounts, delivery, and taxes must be verified by the server before an order is placed.</p>
          <Link className="checkout-link-button" to="/checkout">Continue to checkout <ArrowRight size={16} /></Link>
          <div className="secure-checkout"><LockKeyhole size={13} />Your order is protected</div>
          <p className="delivery-footnote"><Truck size={14} />Delivery options are confirmed at checkout.</p>
        </aside>
      </div>
    </main>
  );
}
