import { useEffect, useState } from "react";
import { ArrowRight, PackageCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/client";
import { getOrders, type OrderDto } from "../api/services";
import { money } from "../components/ProductCard";

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getOrders().then((page) => { if (active) setOrders(page.content); })
      .catch((cause) => { if (active) setError(getApiErrorMessage(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="page-width orders-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Your orders</span></nav>
      <p className="eyebrow">YOUR SHOPSPHERE ACCOUNT</p>
      <h1>Your orders</h1>
      {loading ? <p className="api-loading" role="status">Loading your order history…</p> :
        error ? <div className="api-error" role="alert">{error}<button onClick={() => window.location.reload()}>Try again</button></div> :
          orders.length ? <div className="orders-list">{orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div className="order-card-header"><div><small>ORDER PLACED</small><strong>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(order.createdAt))}</strong></div><div><small>ORDER</small><strong>{order.orderNumber}</strong></div><div><small>TOTAL</small><strong>{money(order.total)}</strong></div><span className="order-status">{order.status.replace(/_/g, " ")}</span></div>
              <div className="order-card-body"><PackageCheck size={21} /><div><strong>{order.items.length} {order.items.length === 1 ? "item" : "items"} · {order.payment.status.replace(/_/g, " ")}</strong><p>{order.deliveryAddress.recipientName} · {order.deliveryAddress.city}, {order.deliveryAddress.region}</p></div></div>
              <ul>{order.items.map((item) => <li key={`${order.id}-${item.productId}`}>{item.name} <span>× {item.quantity}</span></li>)}</ul>
            </article>
          ))}</div> :
            <section className="empty-state orders-empty"><PackageCheck size={25} /><h2>No orders yet</h2><p>Your placed orders will show up here.</p><Link className="hero-cta" to="/products">Explore ShopSphere <ArrowRight size={16} /></Link></section>}
    </main>
  );
}
