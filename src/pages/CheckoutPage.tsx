import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, CreditCard, LockKeyhole, MapPin, Plus, ShieldCheck, ShoppingBag, Truck, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import CartLineItem from "../components/CartLineItem";
import { money } from "../components/ProductCard";
import { initialAddresses, paymentMethods, type DeliveryAddress, type PaymentMethodId } from "../data/checkout";
import { getCartPriceSummary, type Cart } from "../data/cart-pricing";
import { products } from "../data/products";

interface AddressDraft {
  fullName: string;
  street: string;
  unit: string;
  city: string;
  region: string;
  postalCode: string;
  phone: string;
}

interface ConfirmedOrder {
  id: string;
  address: DeliveryAddress;
  payment: PaymentMethodId;
  itemCount: number;
  total: number;
}

const emptyAddress: AddressDraft = {
  fullName: "",
  street: "",
  unit: "",
  city: "",
  region: "",
  postalCode: "",
  phone: "",
};

function CheckoutPriceSummary({ cart }: { cart: Cart }) {
  const summary = getCartPriceSummary(cart, products);
  return (
    <aside className="checkout-summary-card">
      <p className="eyebrow">YOUR ORDER</p>
      <h2>Price summary</h2>
      <div className="price-breakdown">
        <div><span>Items ({summary.itemCount})</span><span>{money(summary.originalSubtotal)}</span></div>
        <div className="savings-row"><span>Product savings</span><span>−{money(summary.productSavings)}</span></div>
        <div><span>Subtotal after savings</span><span>{money(summary.subtotal)}</span></div>
        <div><span>Delivery</span><span>{summary.delivery === 0 ? <strong className="free-label">FREE</strong> : money(summary.delivery)}</span></div>
        <div><span>Estimated taxes</span><span>Calculated at checkout</span></div>
        <div className="estimated-total"><strong>Estimated total</strong><strong>{money(summary.total)}</strong></div>
      </div>
      <p className="estimate-note">Display estimate only. The server must verify item prices, promotions, delivery, and taxes before confirming your order.</p>
      <div className="secure-checkout"><LockKeyhole size={13} />Secure checkout</div>
      <div className="checkout-protection"><ShieldCheck size={17} /><span>Protected checkout<br /><small>Your order details stay safe.</small></span></div>
    </aside>
  );
}

export default function CheckoutPage({
  cart,
  onConfirm,
}: {
  cart: Cart;
  onConfirm: () => void;
}) {
  const summary = getCartPriceSummary(cart, products);
  const [addresses, setAddresses] = useState(initialAddresses);
  const [selectedAddressId, setSelectedAddressId] = useState(initialAddresses[0].id);
  const [payment, setPayment] = useState<PaymentMethodId>("card");
  const [addingAddress, setAddingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState<AddressDraft>(emptyAddress);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);
  const [formError, setFormError] = useState("");

  if (summary.itemCount === 0 && !confirmedOrder) {
    return (
      <main className="page-width checkout-page">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/cart">Your cart</Link><span>/</span><span>Checkout</span></nav>
        <section className="checkout-empty">
          <span className="empty-cart-icon"><Truck size={27} /></span>
          <h1>Your checkout is waiting for a cart.</h1>
          <p>Add a few good finds before continuing.</p>
          <Link className="hero-cta" to="/products">Browse products <ArrowRight size={16} /></Link>
        </section>
      </main>
    );
  }

  const addAddress = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const newAddress: DeliveryAddress = {
      ...addressDraft,
      id: `address-${Date.now()}`,
      unit: addressDraft.unit.trim() || undefined,
    };
    setAddresses((current) => [...current, newAddress]);
    setSelectedAddressId(newAddress.id);
    setAddressDraft(emptyAddress);
    setAddingAddress(false);
    setFormError("");
  };

  const confirmOrder = () => {
    const address = addresses.find((item) => item.id === selectedAddressId);
    if (!address) {
      setFormError("Choose or add a delivery address to continue.");
      return;
    }
    if (!paymentMethods.some((method) => method.id === payment)) {
      setFormError("Choose a payment method to continue.");
      return;
    }
    const unavailableLine = summary.lines.find((line) => line.quantity > (line.product.stock ?? 0));
    if (unavailableLine) {
      setFormError(`${unavailableLine.product.title} is no longer available in that quantity. Please update your cart.`);
      return;
    }
    setConfirmedOrder({
      id: `SS-${Date.now().toString().slice(-8)}`,
      address,
      payment,
      itemCount: summary.itemCount,
      total: summary.total,
    });
    onConfirm();
  };

  if (confirmedOrder) {
    const paymentLabel = paymentMethods.find((method) => method.id === confirmedOrder.payment)?.name ?? "Selected payment method";
    return (
      <main className="page-width checkout-page order-confirmation">
        <div className="confirmation-icon"><Check size={32} /></div>
        <p className="eyebrow">THANK YOU FOR SHOPPING WITH US</p>
        <h1>Your order is in good hands.</h1>
        <p className="confirmation-copy">Your mock order has been placed. In a live store, the server verifies prices, inventory, delivery, taxes, and payment before an order can be confirmed.</p>
        <section className="confirmation-card">
          <div className="confirmation-order-id"><span>Order reference</span><strong>{confirmedOrder.id}</strong></div>
          <div><MapPin size={16} /><span><strong>Delivering to</strong>{confirmedOrder.address.fullName}, {confirmedOrder.address.street}, {confirmedOrder.address.city}, {confirmedOrder.address.region} {confirmedOrder.address.postalCode}</span></div>
          <div><CreditCard size={16} /><span><strong>Payment method</strong>{paymentLabel} (mock)</span></div>
          <div><ShoppingBag size={16} /><span><strong>Order total (estimate)</strong>{money(confirmedOrder.total)} · {confirmedOrder.itemCount} items</span></div>
        </section>
        <Link className="hero-cta" to="/">Continue exploring <ArrowRight size={16} /></Link>
      </main>
    );
  }

  const selectedAddress = addresses.find((address) => address.id === selectedAddressId);

  return (
    <main className="page-width checkout-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/cart">Your cart</Link><span>/</span><span>Checkout</span></nav>
      <div className="checkout-heading"><div><p className="eyebrow">ALMOST HOME</p><h1>Secure checkout</h1><p>Review your delivery details and order before you confirm.</p></div><div className="checkout-steps"><span className="complete"><Check size={13} /> Cart</span><i /><span className="current">Checkout</span><i /><span>Confirmation</span></div></div>
      <div className="checkout-layout">
        <div className="checkout-main">
          <section className="checkout-panel">
            <div className="checkout-panel-heading"><span className="checkout-step-number">1</span><div><h2>Delivery address</h2><p>Where should we send your good finds?</p></div></div>
            <div className="address-options">
              {addresses.map((address) => (
                <label className={`address-option ${selectedAddressId === address.id ? "selected" : ""}`} key={address.id}>
                  <input type="radio" name="delivery-address" value={address.id} checked={selectedAddressId === address.id} onChange={() => { setSelectedAddressId(address.id); setFormError(""); }} />
                  <span className="address-option-content"><strong>{address.fullName} <span>{address.id === "home" ? "HOME" : address.id === "work" ? "WORK" : "NEW"}</span></strong><span>{address.street}{address.unit ? `, ${address.unit}` : ""}</span><span>{address.city}, {address.region} {address.postalCode}</span><span>{address.phone}</span></span>
                  {selectedAddressId === address.id && <Check size={17} className="address-selected-check" />}
                </label>
              ))}
            </div>
            {!addingAddress ? (
              <button className="add-address-trigger" onClick={() => setAddingAddress(true)}><Plus size={15} /> Add a new address</button>
            ) : (
              <form className="address-form" onSubmit={addAddress}>
                <div className="address-form-heading"><strong>Add a delivery address</strong><button type="button" onClick={() => setAddingAddress(false)}>Cancel</button></div>
                <div className="address-fields">
                  <label>Full name<input required autoComplete="name" value={addressDraft.fullName} onChange={(event) => setAddressDraft({ ...addressDraft, fullName: event.target.value })} /></label>
                  <label>Street address<input required autoComplete="street-address" value={addressDraft.street} onChange={(event) => setAddressDraft({ ...addressDraft, street: event.target.value })} /></label>
                  <label>Apartment, suite, etc. <span>Optional</span><input autoComplete="address-line2" value={addressDraft.unit} onChange={(event) => setAddressDraft({ ...addressDraft, unit: event.target.value })} /></label>
                  <div className="address-city-fields">
                    <label>City<input required autoComplete="address-level2" value={addressDraft.city} onChange={(event) => setAddressDraft({ ...addressDraft, city: event.target.value })} /></label>
                    <label>State<input required autoComplete="address-level1" maxLength={24} value={addressDraft.region} onChange={(event) => setAddressDraft({ ...addressDraft, region: event.target.value })} /></label>
                    <label>ZIP code<input required autoComplete="postal-code" value={addressDraft.postalCode} onChange={(event) => setAddressDraft({ ...addressDraft, postalCode: event.target.value })} /></label>
                  </div>
                  <label>Phone number<input required type="tel" autoComplete="tel" value={addressDraft.phone} onChange={(event) => setAddressDraft({ ...addressDraft, phone: event.target.value })} /></label>
                </div>
                <button className="save-address-button" type="submit">Save and use this address</button>
              </form>
            )}
          </section>

          <section className="checkout-panel">
            <div className="checkout-panel-heading"><span className="checkout-step-number">2</span><div><h2>Payment method</h2><p>Choose how you'd like to pay. Payment is simulated in this demo.</p></div></div>
            <div className="payment-options">
              {paymentMethods.map((method) => (
                <label className={`payment-option ${payment === method.id ? "selected" : ""}`} key={method.id}>
                  <input type="radio" name="payment-method" value={method.id} checked={payment === method.id} onChange={() => { setPayment(method.id); setFormError(""); }} />
                  <span className="payment-option-icon">{method.icon === "card" ? <CreditCard size={18} /> : method.icon === "wallet" ? <Wallet size={18} /> : <Truck size={18} />}</span>
                  <span className="payment-option-copy"><strong>{method.name}</strong><small>{method.detail}</small></span>
                  {method.id === "card" && <span className="card-brands">VISA · MC</span>}
                </label>
              ))}
            </div>
          </section>

          <section className="checkout-panel review-order-panel">
            <div className="checkout-panel-heading"><span className="checkout-step-number">3</span><div><h2>Review your items</h2><p>{summary.itemCount} {summary.itemCount === 1 ? "item" : "items"} in your order</p></div><Link to="/cart">Edit cart</Link></div>
            <div className="checkout-order-lines">{summary.lines.map((line) => <CartLineItem key={line.product.id} line={line} readOnly />)}</div>
            {selectedAddress && <div className="review-delivery"><Truck size={16} /><span>Delivering to <strong>{selectedAddress.fullName}</strong> · {selectedAddress.city}, {selectedAddress.region}</span></div>}
          </section>
          {formError && <p className="checkout-error" role="alert">{formError}</p>}
          <button className="confirm-order-button" onClick={confirmOrder}>Confirm mock order <ArrowRight size={16} /></button>
          <p className="confirm-disclaimer">No payment will be collected. This mock confirmation is for frontend testing only.</p>
          <Link className="back-to-cart-link" to="/cart"><ArrowLeft size={14} /> Return to cart</Link>
        </div>
        <div className="checkout-aside"><CheckoutPriceSummary cart={cart} /><div className="checkout-help"><ShieldCheck size={17} /><span><strong>Shopping with peace of mind</strong><small>Friendly support and easy 30-day returns.</small></span></div></div>
      </div>
    </main>
  );
}
