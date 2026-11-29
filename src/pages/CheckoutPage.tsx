import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, Check, CreditCard, LockKeyhole, MapPin, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { getApiErrorMessage } from "../api/client";
import { cancelOrder, createOrder, createPaymentIntent, getAddresses, getOrder, getPayment, saveAddress, type AddressDto, type AddressInput, type OrderDto, type PaymentIntentDto } from "../api/services";
import CartLineItem from "../components/CartLineItem";
import { money } from "../components/ProductCard";
import type { CartPriceSummary } from "../data/cart-pricing";

interface AddressDraft {
  recipientName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  phone: string;
  defaultAddress: boolean;
}

const emptyAddress: AddressDraft = {
  recipientName: "", addressLine1: "", addressLine2: "", city: "", region: "", postalCode: "",
  country: "US", phone: "", defaultAddress: false,
};
const PENDING_ORDER_KEY = "shopsphere-pending-order";

const paymentMethods = [
  { id: "CARD" as const, name: "Card or supported wallet", detail: "Securely processed by Stripe test mode.", icon: "card" },
  { id: "CASH_ON_DELIVERY" as const, name: "Pay on delivery", detail: "Payment is recorded as pending.", icon: "delivery" },
];

function StripePaymentForm({ submitting, onPaymentSubmitted }: { submitting: boolean; onPaymentSubmitted: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState("");

  const submitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    setError("");
    try {
      const result = await stripe.confirmPayment({ elements, redirect: "if_required" });
      if (result.error) {
        setError(result.error.message ?? "Stripe could not confirm this payment. Check the details and try again.");
        return;
      }
      onPaymentSubmitted();
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    }
  };

  return (
    <form className="stripe-payment-form" onSubmit={(event) => void submitPayment(event)}>
      <PaymentElement />
      {error && <p className="checkout-error" role="alert">{error}</p>}
      <button className="confirm-order-button" type="submit" disabled={!stripe || !elements || submitting}>
        {submitting ? "Confirming with Stripe…" : "Pay securely"} <LockKeyhole size={15} />
      </button>
      <p className="confirm-disclaimer">Test mode only. ShopSphere confirms payment from Stripe's signed server webhook.</p>
    </form>
  );
}

export default function CheckoutPage({
  summary,
  loading,
  onConfirm,
}: {
  summary: CartPriceSummary;
  loading: boolean;
  onConfirm: () => Promise<void>;
}) {
  const [addresses, setAddresses] = useState<AddressDto[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<(typeof paymentMethods)[number]["id"]>("CARD");
  const [addingAddress, setAddingAddress] = useState(false);
  const [draft, setDraft] = useState(emptyAddress);
  const [order, setOrder] = useState<OrderDto | null>(null);
  const [pendingOrder, setPendingOrder] = useState<OrderDto | null>(null);
  const [paymentIntent, setPaymentIntent] = useState<PaymentIntentDto | null>(null);
  const [paymentWaiting, setPaymentWaiting] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [resumingOrder, setResumingOrder] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const stripePromise = useMemo(
    () => paymentIntent?.publishableKey ? loadStripe(paymentIntent.publishableKey) : null,
    [paymentIntent?.publishableKey],
  );

  useEffect(() => {
    let active = true;
    getAddresses().then((items) => {
      if (!active) return;
      setAddresses(items);
      setSelectedAddressId(items.find((item) => item.defaultAddress)?.id ?? items[0]?.id ?? null);
    }).catch((cause) => { if (active) setError(getApiErrorMessage(cause)); })
      .finally(() => { if (active) setLoadingAddresses(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const savedOrderId = window.localStorage.getItem(PENDING_ORDER_KEY);
    if (!savedOrderId) return;
    const orderId = Number(savedOrderId);
    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      setError("The saved payment session is invalid. Remove its pending-order entry and restart checkout.");
      return;
    }

    let active = true;
    const resumeOrder = async () => {
      setResumingOrder(true);
      try {
        const [savedOrder, payment] = await Promise.all([getOrder(orderId), getPayment(orderId)]);
        if (!active) return;
        if (payment.status === "CAPTURED" || payment.method === "CASH_ON_DELIVERY") {
          setOrder({ ...savedOrder, payment: { ...savedOrder.payment, status: payment.status } });
          window.localStorage.removeItem(PENDING_ORDER_KEY);
          await onConfirm();
          return;
        }
        if (payment.status === "CANCELLED" || savedOrder.status === "CANCELLED") {
          window.localStorage.removeItem(PENDING_ORDER_KEY);
          setError("This unpaid order was canceled and its reserved inventory was released.");
          await onConfirm();
          return;
        }

        setPendingOrder(savedOrder);
        setPaymentStatus(payment.status);
        setPaymentWaiting(payment.status !== "FAILED");
        if (payment.status === "FAILED") {
          setError("Stripe reported that the payment did not complete. You can securely try again.");
        }
        const intent = await createPaymentIntent(orderId);
        if (!active) return;
        setPaymentIntent(intent);
        if (!intent.clientSecret || intent.status === "succeeded") {
          const currentPayment = await getPayment(orderId);
          if (!active) return;
          setPaymentStatus(currentPayment.status);
          if (currentPayment.status === "CAPTURED") {
            setOrder({ ...savedOrder, payment: { ...savedOrder.payment, status: "CAPTURED" } });
            setPendingOrder(null);
            setPaymentWaiting(false);
            window.localStorage.removeItem(PENDING_ORDER_KEY);
            await onConfirm();
          }
        }
      } catch (cause) {
        if (active) {
          setPaymentWaiting(false);
          setError(getApiErrorMessage(cause));
        }
      } finally {
        if (active) setResumingOrder(false);
      }
    };
    void resumeOrder();
    return () => { active = false; };
  }, [onConfirm]);

  const addAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    try {
      const saved = await saveAddress({ ...draft, addressLine2: draft.addressLine2.trim() || null } satisfies AddressInput);
      setAddresses((current) => [...current, saved]);
      setSelectedAddressId(saved.id);
      setDraft(emptyAddress);
      setAddingAddress(false);
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    }
  };

  const preparePayment = async (orderId: number, orderToCheck?: OrderDto) => {
    setError("");
    setSubmitting(true);
    try {
      const intent = await createPaymentIntent(orderId);
      setPaymentIntent(intent);
      if (!intent.clientSecret || intent.status === "succeeded") {
        await checkPaymentStatus(orderId, orderToCheck);
      }
    } catch (cause) {
      setPaymentWaiting(false);
      setError(getApiErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  const checkPaymentStatus = useCallback(async (orderId: number, fallbackOrder?: OrderDto) => {
    const payment = await getPayment(orderId);
    setPaymentStatus(payment.status);
    if (payment.status === "CAPTURED") {
      const confirmed = fallbackOrder ?? pendingOrder;
      if (confirmed) setOrder({ ...confirmed, payment: { ...confirmed.payment, status: "CAPTURED" } });
      window.localStorage.removeItem(PENDING_ORDER_KEY);
      setPendingOrder(null);
      setPaymentWaiting(false);
      await onConfirm();
      return "CAPTURED";
    }
    if (payment.status === "FAILED") {
      setError("Stripe reported that the payment did not complete. You can securely try again.");
      return "FAILED";
    }
    if (payment.status === "CANCELLED") {
      setError("This order was canceled and its reserved inventory was released.");
      setPendingOrder(null);
      setPaymentIntent(null);
      setPaymentWaiting(false);
      window.localStorage.removeItem(PENDING_ORDER_KEY);
      await onConfirm();
      return "CANCELLED";
    }
    setPaymentWaiting(true);
    return payment.status;
  }, [onConfirm, pendingOrder]);

  const waitForServerConfirmation = useCallback(async () => {
    if (!pendingOrder) return;
    setSubmitting(true);
    setPaymentWaiting(true);
    setError("");
    try {
      for (let attempt = 0; attempt < 15; attempt += 1) {
        const status = await checkPaymentStatus(pendingOrder.id, pendingOrder);
        if (status !== "PENDING" && status !== "AUTHORIZED") return;
        await new Promise((resolve) => window.setTimeout(resolve, 1200));
      }
      setPaymentStatus("PENDING");
      setError("Payment was submitted. Stripe's server confirmation is still pending; do not submit another order.");
    } catch (cause) {
      setError(getApiErrorMessage(cause));
      setPaymentWaiting(true);
    } finally {
      setSubmitting(false);
    }
  }, [checkPaymentStatus, pendingOrder]);

  const confirmOrder = async () => {
    if (!selectedAddressId) {
      setError("Choose or add a delivery address to continue.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const created = await createOrder(selectedAddressId, paymentMethod);
      if (paymentMethod === "CASH_ON_DELIVERY") {
        setOrder(created);
        window.localStorage.removeItem(PENDING_ORDER_KEY);
        await onConfirm();
      } else {
        window.localStorage.setItem(PENDING_ORDER_KEY, String(created.id));
        setPendingOrder(created);
        await preparePayment(created.id, created);
      }
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  const cancelPendingOrder = async () => {
    if (!pendingOrder) return;
    setSubmitting(true);
    setError("");
    try {
      const result = await cancelOrder(pendingOrder.id);
      if (result.status === "CAPTURED") {
        setError("The payment completed before cancellation. The order cannot be canceled here.");
        setPaymentStatus("CAPTURED");
      } else {
        setPendingOrder(null);
        setPaymentIntent(null);
        setPaymentWaiting(false);
        window.localStorage.removeItem(PENDING_ORDER_KEY);
        await onConfirm();
      }
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  if (order) {
    return (
      <main className="page-width checkout-page order-confirmation">
        <div className="confirmation-icon"><Check size={32} /></div><p className="eyebrow">THANK YOU FOR SHOPPING WITH US</p><h1>Your order is in good hands.</h1>
        <p className="confirmation-copy">{order.payment.method === "CASH_ON_DELIVERY"
          ? "ShopSphere has confirmed your order. Payment will be collected on delivery."
          : order.payment.status === "CAPTURED"
            ? "ShopSphere has confirmed your order and securely processed your payment."
            : "Your order has been placed. Stripe payment confirmation is still pending."}</p>
        <section className="confirmation-card">
          <div className="confirmation-order-id"><span>Order number</span><strong>{order.orderNumber}</strong></div>
          <div><MapPin size={16} /><span><strong>Delivering to</strong>{order.deliveryAddress.recipientName}, {order.deliveryAddress.addressLine1}, {order.deliveryAddress.city}, {order.deliveryAddress.region} {order.deliveryAddress.postalCode}{order.deliveryAddress.phone ? ` · ${order.deliveryAddress.phone}` : ""}</span></div>
          <div><CreditCard size={16} /><span><strong>Payment status</strong>{order.payment.method.replace(/_/g, " ")} · {order.payment.status}</span></div>
          <div><ShoppingBag size={16} /><span><strong>Order total (server verified)</strong>{money(order.total)} · {order.items.reduce((count, item) => count + item.quantity, 0)} items</span></div>
        </section>
        <Link className="hero-cta" to="/account/orders">View your orders <ArrowRight size={16} /></Link>
      </main>
    );
  }

  if (resumingOrder) return <main className="page-width api-loading" role="status">Restoring your secure payment session…</main>;
  if (loading) return <main className="page-width api-loading" role="status">Loading your secure checkout…</main>;
  if (summary.itemCount === 0 && !pendingOrder) return <main className="page-width checkout-page"><section className="checkout-empty"><span className="empty-cart-icon"><Truck size={27} /></span><h1>Your checkout is waiting for a cart.</h1><p>Add a few good finds before continuing.</p><Link className="hero-cta" to="/products">Browse products <ArrowRight size={16} /></Link>{error && <p className="checkout-error" role="alert">{error}</p>}</section></main>;

  const selectedAddress = addresses.find((address) => address.id === selectedAddressId);
  const orderItemCount = pendingOrder?.items.reduce((count, item) => count + item.quantity, 0) ?? summary.itemCount;
  const originalSubtotal = pendingOrder ? pendingOrder.subtotal + pendingOrder.discount : summary.originalSubtotal;
  const productSavings = pendingOrder?.discount ?? summary.productSavings;
  const subtotal = pendingOrder?.subtotal ?? summary.subtotal;
  const delivery = pendingOrder?.delivery ?? summary.delivery;
  const total = pendingOrder?.total ?? summary.total;

  return (
    <main className="page-width checkout-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/cart">Your cart</Link><span>/</span><span>Checkout</span></nav>
      <div className="checkout-heading"><div><p className="eyebrow">ALMOST HOME</p><h1>Secure checkout</h1><p>Review your delivery details and order before you confirm.</p></div><div className="checkout-steps"><span className="complete"><Check size={13} /> Cart</span><i /><span className="current">Checkout</span><i /><span>Confirmation</span></div></div>
      <div className="checkout-layout">
        <div className="checkout-main">
          {!pendingOrder && <section className="checkout-panel">
            <div className="checkout-panel-heading"><span className="checkout-step-number">1</span><div><h2>Delivery address</h2><p>Where should we send your good finds?</p></div></div>
            {loadingAddresses ? <p className="api-loading">Loading saved addresses…</p> : addresses.length ? <div className="address-options">{addresses.map((address) => (
              <label className={`address-option ${selectedAddressId === address.id ? "selected" : ""}`} key={address.id}>
                <input type="radio" name="delivery-address" value={address.id} checked={selectedAddressId === address.id} onChange={() => { setSelectedAddressId(address.id); setError(""); }} />
                <span className="address-option-content"><strong>{address.recipientName} <span>{address.defaultAddress ? "DEFAULT" : "SAVED"}</span></strong><span>{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ""}</span><span>{address.city}, {address.region} {address.postalCode}</span><span>{address.phone}</span></span>
                {selectedAddressId === address.id && <Check size={17} className="address-selected-check" />}
              </label>
            ))}</div> : <p className="empty-inline">You don't have a saved address yet. Add one to continue.</p>}
            {!addingAddress ? <button className="add-address-trigger" onClick={() => setAddingAddress(true)}><Plus size={15} /> Add a new address</button> : (
              <form className="address-form" onSubmit={(event) => void addAddress(event)}>
                <div className="address-form-heading"><strong>Add a delivery address</strong><button type="button" onClick={() => setAddingAddress(false)}>Cancel</button></div>
                <div className="address-fields">
                  <label>Full name<input required autoComplete="name" maxLength={120} value={draft.recipientName} onChange={(event) => setDraft({ ...draft, recipientName: event.target.value })} /></label>
                  <label>Street address<input required autoComplete="address-line1" maxLength={180} value={draft.addressLine1} onChange={(event) => setDraft({ ...draft, addressLine1: event.target.value })} /></label>
                  <label>Apartment, suite, etc. <span>Optional</span><input autoComplete="address-line2" maxLength={180} value={draft.addressLine2} onChange={(event) => setDraft({ ...draft, addressLine2: event.target.value })} /></label>
                  <div className="address-city-fields"><label>City<input required autoComplete="address-level2" maxLength={100} value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} /></label><label>State<input required autoComplete="address-level1" maxLength={100} value={draft.region} onChange={(event) => setDraft({ ...draft, region: event.target.value })} /></label><label>ZIP code<input required autoComplete="postal-code" maxLength={20} value={draft.postalCode} onChange={(event) => setDraft({ ...draft, postalCode: event.target.value })} /></label></div>
                  <label>Country code<input required autoComplete="country" minLength={2} maxLength={2} value={draft.country} onChange={(event) => setDraft({ ...draft, country: event.target.value.toUpperCase() })} /></label>
                  <label>Phone number<input required type="tel" autoComplete="tel" maxLength={32} value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} /></label>
                  <label className="filter-option"><input type="checkbox" checked={draft.defaultAddress} onChange={(event) => setDraft({ ...draft, defaultAddress: event.target.checked })} />Make this my default address</label>
                </div>
                <button className="save-address-button" type="submit">Save and use this address</button>
              </form>
            )}
          </section>}
          {!pendingOrder && <section className="checkout-panel"><div className="checkout-panel-heading"><span className="checkout-step-number">2</span><div><h2>Payment method</h2><p>Card and wallet payments use Stripe test mode. No live charges are made.</p></div></div>
            <div className="payment-options">{paymentMethods.map((method) => <label className={`payment-option ${paymentMethod === method.id ? "selected" : ""}`} key={method.id}>
              <input type="radio" name="payment-method" value={method.id} checked={paymentMethod === method.id} onChange={() => setPaymentMethod(method.id)} />
              <span className="payment-option-icon">{method.icon === "card" ? <CreditCard size={18} /> : <Truck size={18} />}</span>
              <span className="payment-option-copy"><strong>{method.name}</strong><small>{method.detail}</small></span>
            </label>)}</div>
          </section>}
          {!pendingOrder && <section className="checkout-panel review-order-panel"><div className="checkout-panel-heading"><span className="checkout-step-number">3</span><div><h2>Review your items</h2><p>{summary.itemCount} {summary.itemCount === 1 ? "item" : "items"} in your order</p></div><Link to="/cart">Edit cart</Link></div>
            <div className="checkout-order-lines">{summary.lines.map((line) => <CartLineItem key={line.product.id} line={line} readOnly />)}</div>
            {selectedAddress && <div className="review-delivery"><Truck size={16} /><span>Delivering to <strong>{selectedAddress.recipientName}</strong> · {selectedAddress.city}, {selectedAddress.region}</span></div>}
          </section>}
          {error && <p className="checkout-error" role="alert">{error}</p>}
          {paymentIntent?.clientSecret && paymentIntent.status !== "succeeded" && (
            <section className="checkout-panel stripe-payment-panel">
              <div className="checkout-panel-heading"><span className="checkout-step-number">4</span><div><h2>Secure Stripe payment</h2><p>Order {pendingOrder?.orderNumber} · {money(paymentIntent.amount)}</p></div></div>
              <Elements stripe={stripePromise} options={{ clientSecret: paymentIntent.clientSecret }}>
                <StripePaymentForm submitting={submitting} onPaymentSubmitted={() => { void waitForServerConfirmation(); }} />
              </Elements>
            </section>
          )}
          {pendingOrder && !paymentIntent && <button className="confirm-order-button" onClick={() => void preparePayment(pendingOrder.id, pendingOrder)} disabled={submitting}>{submitting ? "Connecting to Stripe…" : "Retry secure payment setup"} <ArrowRight size={16} /></button>}
          {pendingOrder && paymentWaiting && <section className="checkout-panel payment-pending-panel" role="status"><h2>Waiting for secure payment confirmation</h2><p>Stripe is processing order {pendingOrder.orderNumber}. ShopSphere only marks it paid after a signed server notification.</p><p>Current server status: <strong>{paymentStatus || "PENDING"}</strong></p><button className="text-link" onClick={() => void waitForServerConfirmation()} disabled={submitting}>Check payment status</button><button className="cart-remove-link" onClick={() => void cancelPendingOrder()} disabled={submitting}>Cancel unpaid order and release reserved stock</button></section>}
          {!pendingOrder && <><button className="confirm-order-button" onClick={() => void confirmOrder()} disabled={submitting || loadingAddresses || !addresses.length}>{submitting ? "Placing your order…" : "Place order"} <ArrowRight size={16} /></button><p className="confirm-disclaimer">Final prices, discounts, stock, delivery, and totals are calculated and verified by ShopSphere.</p><Link className="back-to-cart-link" to="/cart">Return to cart</Link></>}
        </div>
        <div className="checkout-aside"><aside className="checkout-summary-card"><p className="eyebrow">YOUR ORDER</p><h2>Price summary</h2><div className="price-breakdown">
        <div><span>Items ({orderItemCount})</span><span>{money(originalSubtotal)}</span></div>
        {pendingOrder && <div className="pending-order-items">{pendingOrder.items.map((item) => <span key={`${item.productId}-${item.sku}`}>{item.name} × {item.quantity}<strong>{money(item.lineTotal)}</strong></span>)}</div>}
        <div className="savings-row"><span>Product savings</span><span>−{money(productSavings)}</span></div>
        <div><span>Subtotal after savings</span><span>{money(subtotal)}</span></div>
        <div><span>Delivery</span><span>{delivery === 0 ? <strong className="free-label">FREE</strong> : money(delivery)}</span></div>
        <div><span>Taxes</span><span>{pendingOrder ? money(pendingOrder.tax) : "Calculated at checkout"}</span></div>
        <div className="estimated-total"><strong>{pendingOrder ? "Order total" : "Estimated total"}</strong><strong>{money(total)}</strong></div>
        </div><p className="estimate-note">The server recalculates order totals from current catalog prices and inventory.</p><div className="secure-checkout"><LockKeyhole size={13} />Secure checkout</div><div className="checkout-protection"><ShieldCheck size={17} /><span>Protected checkout<br /><small>Your order details stay safe.</small></span></div></aside></div>
      </div>
    </main>
  );
}
