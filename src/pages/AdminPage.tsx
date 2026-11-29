import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Archive, ArrowUpRight, Boxes, Check, ChevronLeft, ChevronRight,
  ClipboardList, ImagePlus, LayoutDashboard, LogOut, Menu, Package, Pencil, Plus,
  RefreshCw, Search, ShieldCheck, ShoppingCart, Tags, Truck, UsersRound, X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/client";
import {
  archiveAdminCategory, archiveAdminProduct, getAdminCategories, getAdminCustomers,
  getAdminDashboard, getAdminInventory, getAdminOrders, getAdminProducts,
  saveAdminCategory, saveAdminProduct, updateAdminOrderStatus, updateProductStock,
  uploadAdminProductImage, type AdminCategoryDto, type AdminCustomerDto,
  type AdminDashboardDto, type AdminOrderDto, type AdminProductDto,
  type LowStockProductDto,
} from "../api/services";
import { useAuth } from "../auth/AuthContext";

type AdminTab = "overview" | "products" | "categories" | "inventory" | "orders" | "customers";
type ProductDraft = {
  id?: number;
  sku: string;
  name: string;
  description: string;
  brand: string;
  categoryId: string;
  price: string;
  originalPrice: string;
  stockQuantity: string;
  active: boolean;
  imageUrls: string[];
};
type CategoryDraft = { id?: number; name: string; slug: string; description: string };
type AdminPageData<T> = { content: T[]; totalPages: number; totalElements: number };

const navigation: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "categories", label: "Categories", icon: Tags },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "customers", label: "Customers", icon: UsersRound },
];
const nextOrderStatus: Record<string, string> = {
  CONFIRMED: "PROCESSING",
  PROCESSING: "SHIPPED",
  SHIPPED: "DELIVERED",
};
const salesCurrency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const exactCurrency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

function formatDate(value: string) {
  return shortDate.format(new Date(value));
}

function emptyProductDraft(): ProductDraft {
  return { sku: "", name: "", description: "", brand: "", categoryId: "", price: "", originalPrice: "", stockQuantity: "0", active: true, imageUrls: [] };
}

function productDraftFromProduct(product: AdminProductDto): ProductDraft {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    description: product.description,
    brand: product.brand,
    categoryId: String(product.categoryId),
    price: String(product.price),
    originalPrice: String(product.originalPrice),
    stockQuantity: String(product.stockQuantity),
    active: product.active,
    imageUrls: product.images.map((image) => image.url),
  };
}

function PageControls({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages < 2) return null;
  return (
    <div className="admin-pagination">
      <span>Page {page + 1} of {totalPages}</span>
      <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => onChange(page - 1)}><ChevronLeft size={16} /></button>
      <button type="button" aria-label="Next page" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}><ChevronRight size={16} /></button>
    </div>
  );
}

function RevenueChart({ points }: { points: AdminDashboardDto["revenue"] }) {
  const width = 720;
  const height = 220;
  const padding = { top: 16, right: 12, bottom: 30, left: 12 };
  const max = Math.max(1, ...points.map((point) => point.amount));
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const coordinates = points.map((point, index) => ({
    x: padding.left + (points.length <= 1 ? 0 : (index / (points.length - 1)) * innerWidth),
    y: padding.top + innerHeight - (point.amount / max) * innerHeight,
    point,
  }));
  const line = coordinates.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${padding.left},${height - padding.bottom} ${line} ${width - padding.right},${height - padding.bottom}`;

  return (
    <div className="admin-chart-wrap">
      <svg className="admin-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Revenue over the last 14 days">
        <defs><linearGradient id="revenue-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#5576e8" stopOpacity=".25" /><stop offset="100%" stopColor="#5576e8" stopOpacity="0" /></linearGradient></defs>
        {[0, 0.5, 1].map((fraction) => {
          const y = padding.top + innerHeight * fraction;
          return <line key={fraction} x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="admin-chart-gridline" />;
        })}
        <polygon points={area} fill="url(#revenue-fill)" />
        <polyline points={line} className="admin-chart-line" />
        {coordinates.map(({ x, point }, index) => (
          index % 3 === 0 || index === coordinates.length - 1
            ? <text key={point.date} x={x} y={height - 7} className="admin-chart-label" textAnchor={index === 0 ? "start" : index === coordinates.length - 1 ? "end" : "middle"}>{formatDate(point.date)}</text>
            : null
        ))}
      </svg>
      <div className="admin-chart-total"><strong>{salesCurrency.format(points.reduce((sum, point) => sum + point.amount, 0))}</strong><span>Revenue across the last 14 days</span></div>
    </div>
  );
}

function AdminTable({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`admin-table-scroll ${className}`}><table className="admin-table">{children}</table></div>;
}

export default function AdminPage() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [dashboard, setDashboard] = useState<AdminDashboardDto | null>(null);
  const [products, setProducts] = useState<AdminPageData<AdminProductDto>>({ content: [], totalPages: 0, totalElements: 0 });
  const [categories, setCategories] = useState<AdminCategoryDto[]>([]);
  const [inventory, setInventory] = useState<AdminPageData<LowStockProductDto>>({ content: [], totalPages: 0, totalElements: 0 });
  const [orders, setOrders] = useState<AdminPageData<AdminOrderDto>>({ content: [], totalPages: 0, totalElements: 0 });
  const [customers, setCustomers] = useState<AdminPageData<AdminCustomerDto>>({ content: [], totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [productSearch, setProductSearch] = useState("");
  const [productSearchDraft, setProductSearchDraft] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerSearchDraft, setCustomerSearchDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [error, setError] = useState("");
  const [dashboardError, setDashboardError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [productEditor, setProductEditor] = useState<ProductDraft | null>(null);
  const [categoryEditor, setCategoryEditor] = useState<CategoryDraft | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [savingStockId, setSavingStockId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setDashboardLoading(true);
    setDashboardError("");
    getAdminDashboard()
      .then((response) => { if (active) setDashboard(response); })
      .catch((cause) => { if (active) setDashboardError(getApiErrorMessage(cause)); })
      .finally(() => { if (active) setDashboardLoading(false); });
    return () => { active = false; };
  }, [refreshKey]);

  useEffect(() => {
    let active = true;
    if (tab === "overview") return () => { active = false; };
    setLoading(true);
    setError("");
    const loadSection = async () => {
      try {
        if (tab === "products") {
          const [productPage, categoryRows] = await Promise.all([
            getAdminProducts(productSearch, page),
            getAdminCategories(),
          ]);
          if (active) {
            setProducts(productPage);
            setCategories(categoryRows);
          }
        } else if (tab === "categories") {
          const categoryRows = await getAdminCategories();
          if (active) setCategories(categoryRows);
        } else if (tab === "inventory") {
          const inventoryPage = await getAdminInventory(page);
          if (active) {
            setInventory(inventoryPage);
            setStockDrafts(Object.fromEntries(inventoryPage.content.map((product) => [product.id, String(product.stockQuantity)])));
          }
        } else if (tab === "orders") {
          const orderPage = await getAdminOrders(page);
          if (active) setOrders(orderPage);
        } else {
          const customerPage = await getAdminCustomers(customerSearch, page);
          if (active) setCustomers(customerPage);
        }
      } catch (cause) {
        if (active) setError(getApiErrorMessage(cause));
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadSection();
    return () => { active = false; };
  }, [tab, page, productSearch, customerSearch, refreshKey]);

  const activeSection = useMemo(() => navigation.find((item) => item.id === tab)?.label ?? "Overview", [tab]);
  const selectTab = (next: AdminTab) => {
    setTab(next);
    setPage(0);
    setError("");
    setNotice("");
    setSidebarOpen(false);
  };
  const refresh = () => setRefreshKey((current) => current + 1);
  const runProductSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(0);
    setProductSearch(productSearchDraft.trim());
  };
  const runCustomerSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(0);
    setCustomerSearch(customerSearchDraft.trim());
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!productEditor) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const uploaded = await Promise.all(selectedFiles.map(uploadAdminProductImage));
      const imageUrls = [...productEditor.imageUrls, ...uploaded.map((image) => image.url)];
      const saved = await saveAdminProduct({
        sku: productEditor.sku.trim(),
        name: productEditor.name.trim(),
        description: productEditor.description.trim(),
        brand: productEditor.brand.trim(),
        categoryId: Number(productEditor.categoryId),
        price: Number(productEditor.price),
        originalPrice: Number(productEditor.originalPrice),
        stockQuantity: Number(productEditor.stockQuantity),
        active: productEditor.active,
        imageUrls,
      }, productEditor.id);
      setNotice(`${saved.name} ${productEditor.id ? "updated" : "added"} successfully.`);
      setProductEditor(null);
      setSelectedFiles([]);
      refresh();
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!categoryEditor) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await saveAdminCategory({
        name: categoryEditor.name.trim(),
        slug: categoryEditor.slug.trim(),
        description: categoryEditor.description.trim(),
      }, categoryEditor.id);
      setNotice(`${saved.name} ${categoryEditor.id ? "updated" : "created"} successfully.`);
      setCategoryEditor(null);
      refresh();
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const archiveProduct = async (product: AdminProductDto) => {
    if (!window.confirm(`Archive “${product.name}”? It will no longer appear in the storefront.`)) return;
    setError("");
    try {
      await archiveAdminProduct(product.id);
      setNotice(`${product.name} was archived.`);
      refresh();
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    }
  };

  const archiveCategory = async (category: AdminCategoryDto) => {
    if (!window.confirm(`Archive “${category.name}”?`)) return;
    setError("");
    try {
      await archiveAdminCategory(category.id);
      setNotice(`${category.name} was archived.`);
      refresh();
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    }
  };

  const saveStock = async (product: LowStockProductDto) => {
    const quantity = Number(stockDrafts[product.id]);
    if (!Number.isInteger(quantity) || quantity < 0) {
      setError("Enter a whole-number stock quantity of zero or more.");
      return;
    }
    setSavingStockId(product.id);
    setError("");
    setNotice("");
    try {
      const updated = await updateProductStock(product.id, quantity, "Admin inventory adjustment");
      setInventory((current) => ({
        ...current,
        content: current.content.map((item) => item.id === updated.id ? updated : item),
      }));
      setStockDrafts((current) => ({ ...current, [product.id]: String(updated.stockQuantity) }));
      setNotice(`${updated.name} inventory updated.`);
      refresh();
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    } finally {
      setSavingStockId(null);
    }
  };

  const advanceOrder = async (order: AdminOrderDto) => {
    const status = nextOrderStatus[order.status];
    if (!status) return;
    setError("");
    try {
      const updated = await updateAdminOrderStatus(order.id, status);
      setOrders((current) => ({ ...current, content: current.content.map((item) => item.id === updated.id ? updated : item) }));
      setNotice(`${order.orderNumber} moved to ${status.toLowerCase()}.`);
      refresh();
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    }
  };

  const pageControls = (data: AdminPageData<unknown>) => (
    <PageControls page={page} totalPages={data.totalPages} onChange={(nextPage) => setPage(nextPage)} />
  );

  return (
    <div className="admin-console">
      <aside className={`admin-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <Link to="/" className="admin-brand"><span className="admin-brand-icon"><ShieldCheck size={19} /></span><span>ShopSphere<small>ADMIN CONSOLE</small></span></Link>
        <div className="admin-workspace"><span className="admin-workspace-avatar">{user?.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() ?? "AD"}</span><span><strong>{user?.fullName ?? "Administrator"}</strong><small>Store administrator</small></span></div>
        <p className="admin-nav-label">WORKSPACE</p>
        <nav className="admin-navigation" aria-label="Admin dashboard">
          {navigation.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={tab === id ? "active" : ""} onClick={() => selectTab(id)}><Icon size={17} /><span>{label}</span>{id === "orders" && dashboard?.totalOrders ? <small>{dashboard.totalOrders}</small> : null}</button>)}
        </nav>
        <div className="admin-sidebar-bottom"><Link to="/">View storefront <ArrowUpRight size={15} /></Link><button type="button" onClick={logout}><LogOut size={15} /> Sign out</button></div>
      </aside>
      {sidebarOpen && <button className="admin-sidebar-backdrop" type="button" aria-label="Close admin navigation" onClick={() => setSidebarOpen(false)} />}
      <div className="admin-main">
        <header className="admin-topbar">
          <button type="button" className="admin-mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open admin navigation"><Menu size={20} /></button>
          <div><p>ShopSphere / Admin</p><h1>{activeSection}</h1></div>
          <div className="admin-topbar-actions"><span className="admin-role-chip"><ShieldCheck size={14} /> ADMIN</span><button type="button" className="admin-icon-button" onClick={refresh} aria-label="Refresh dashboard"><RefreshCw size={16} /></button><span className="admin-topbar-user">{user?.fullName ?? "Admin"}</span></div>
        </header>
        <main className="admin-content">
          {error && <div className="admin-alert" role="alert">{error}<button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button></div>}
          {notice && <div className="admin-notice" role="status"><Check size={16} />{notice}<button type="button" onClick={() => setNotice("")} aria-label="Dismiss message"><X size={15} /></button></div>}
          {tab === "overview" && (
            <section className="admin-overview">
              <div className="admin-welcome-line"><div><p className="admin-eyebrow">STORE PERFORMANCE</p><h2>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, {user?.fullName.split(" ")[0] ?? "Admin"}</h2><p>Here’s what’s happening with your store today.</p></div><button type="button" className="admin-secondary-button" onClick={refresh}><RefreshCw size={15} /> Refresh data</button></div>
              {dashboardError && <div className="admin-alert" role="alert">{dashboardError}<button type="button" onClick={refresh}>Retry</button></div>}
              <div className="admin-kpi-grid">
                <article className="admin-kpi-card"><div className="admin-kpi-icon indigo"><ShoppingCart size={18} /></div><span>Total sales</span><strong>{dashboardLoading ? "—" : salesCurrency.format(dashboard?.totalSales ?? 0)}</strong><small><ArrowUpRight size={13} /> Confirmed and fulfilled orders</small></article>
                <article className="admin-kpi-card"><div className="admin-kpi-icon blue"><ClipboardList size={18} /></div><span>Total orders</span><strong>{dashboardLoading ? "—" : (dashboard?.totalOrders ?? 0).toLocaleString()}</strong><small><span className="kpi-dot" /> All order statuses</small></article>
                <article className="admin-kpi-card"><div className="admin-kpi-icon green"><UsersRound size={18} /></div><span>Total customers</span><strong>{dashboardLoading ? "—" : (dashboard?.totalCustomers ?? 0).toLocaleString()}</strong><small><ArrowUpRight size={13} /> Registered customer accounts</small></article>
                <article className="admin-kpi-card"><div className="admin-kpi-icon amber"><Package size={18} /></div><span>Active products</span><strong>{dashboardLoading ? "—" : (dashboard?.totalProducts ?? 0).toLocaleString()}</strong><small><span className="kpi-dot" /> Available in your catalog</small></article>
              </div>
              <div className="admin-dashboard-grid">
                <section className="admin-panel admin-revenue-panel"><div className="admin-panel-heading"><div><h3>Revenue overview</h3><p>Daily sales from confirmed orders</p></div><span className="admin-period-chip">Last 14 days</span></div>{dashboardLoading ? <div className="admin-loading">Loading revenue data…</div> : <RevenueChart points={dashboard?.revenue ?? []} />}</section>
                <section className="admin-panel admin-recent-panel"><div className="admin-panel-heading"><div><h3>Recent orders</h3><p>Latest activity from your store</p></div><button type="button" className="admin-text-button" onClick={() => selectTab("orders")}>View all <ArrowUpRight size={14} /></button></div>
                  {dashboardLoading ? <div className="admin-loading">Loading recent orders…</div> : dashboard?.recentOrders.length ? <AdminTable className="admin-recent-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>{dashboard.recentOrders.map((order) => <tr key={order.id}><td><strong>{order.orderNumber}</strong><small>{formatDate(order.createdAt)}</small></td><td>{order.customerName}</td><td>{exactCurrency.format(order.total)}</td><td><span className={`admin-status ${order.status.toLowerCase()}`}>{order.status.toLowerCase()}</span></td></tr>)}</tbody></AdminTable> : <div className="admin-empty">Orders will appear here as customers check out.</div>}
                </section>
              </div>
              <section className="admin-quick-actions"><div><strong>Quick actions</strong><span>Manage the key parts of your store.</span></div><button type="button" onClick={() => { selectTab("products"); setProductEditor(emptyProductDraft()); setSelectedFiles([]); }}><Plus size={16} /> Add product</button><button type="button" onClick={() => { setCategoryEditor({ name: "", slug: "", description: "" }); selectTab("categories"); }}><Tags size={16} /> Add category</button><button type="button" onClick={() => selectTab("inventory")}><Boxes size={16} /> Review inventory</button></section>
            </section>
          )}

          {tab === "products" && (
            <section className="admin-section">
              <div className="admin-section-heading"><div><h2>Product catalog</h2><p>{products.totalElements.toLocaleString()} products in your catalog</p></div><button type="button" className="admin-primary-button" onClick={() => { setProductEditor(emptyProductDraft()); setSelectedFiles([]); }}><Plus size={16} /> Add product</button></div>
              <form className="admin-search-form" onSubmit={runProductSearch}><Search size={16} /><input aria-label="Search products" placeholder="Search products, SKU, or brand" value={productSearchDraft} onChange={(event) => setProductSearchDraft(event.target.value)} /><button type="submit">Search</button></form>
              {loading ? <div className="admin-loading">Loading products…</div> : products.content.length ? <AdminTable><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead><tbody>{products.content.map((product) => <tr key={product.id}><td><div className="admin-product-cell">{product.images[0] ? <img src={product.images[0].url} alt="" /> : <span className="admin-product-placeholder"><Package size={17} /></span>}<span><strong>{product.name}</strong><small>{product.brand}</small></span></div></td><td>{product.sku}</td><td>{product.category}</td><td>{exactCurrency.format(product.price)}</td><td><span className={product.stockQuantity <= 5 ? "admin-stock-low" : ""}>{product.stockQuantity}</span></td><td><span className={`admin-status ${product.active ? "active" : "archived"}`}>{product.active ? "Active" : "Archived"}</span></td><td><div className="admin-row-actions"><button type="button" onClick={() => { setProductEditor(productDraftFromProduct(product)); setSelectedFiles([]); }} aria-label={`Edit ${product.name}`}><Pencil size={15} /></button>{product.active && <button type="button" onClick={() => void archiveProduct(product)} aria-label={`Archive ${product.name}`}><Archive size={15} /></button>}</div></td></tr>)}</tbody></AdminTable> : <div className="admin-empty">No products match your search.</div>}
              {pageControls(products)}
            </section>
          )}

          {tab === "categories" && (
            <section className="admin-section">
              <div className="admin-section-heading"><div><h2>Categories</h2><p>Organize how customers discover your products.</p></div>{!categoryEditor && <button type="button" className="admin-primary-button" onClick={() => setCategoryEditor({ name: "", slug: "", description: "" })}><Plus size={16} /> Add category</button>}</div>
              {categoryEditor && <form className="admin-inline-form" onSubmit={(event) => void saveCategory(event)}><div className="admin-inline-form-heading"><strong>{categoryEditor.id ? "Edit category" : "New category"}</strong><button type="button" onClick={() => setCategoryEditor(null)} aria-label="Close category form"><X size={16} /></button></div><label>Name<input required maxLength={100} value={categoryEditor.name} onChange={(event) => setCategoryEditor((current) => current ? { ...current, name: event.target.value, slug: current.id ? current.slug : event.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "") } : current)} /></label><label>URL slug<input maxLength={120} value={categoryEditor.slug} onChange={(event) => setCategoryEditor((current) => current ? { ...current, slug: event.target.value } : current)} /></label><label>Description<input maxLength={500} value={categoryEditor.description} onChange={(event) => setCategoryEditor((current) => current ? { ...current, description: event.target.value } : current)} /></label><div className="admin-form-actions"><button type="button" className="admin-secondary-button" onClick={() => setCategoryEditor(null)}>Cancel</button><button type="submit" className="admin-primary-button" disabled={saving}>{saving ? "Saving…" : "Save category"}</button></div></form>}
              {loading ? <div className="admin-loading">Loading categories…</div> : <AdminTable><thead><tr><th>Category</th><th>Slug</th><th>Description</th><th>Status</th><th /></tr></thead><tbody>{categories.map((category) => <tr key={category.id}><td><strong>{category.name}</strong></td><td>/{category.slug}</td><td>{category.description || "—"}</td><td><span className={`admin-status ${category.active ? "active" : "archived"}`}>{category.active ? "Active" : "Archived"}</span></td><td><div className="admin-row-actions"><button type="button" onClick={() => setCategoryEditor({ id: category.id, name: category.name, slug: category.slug, description: category.description ?? "" })} aria-label={`Edit ${category.name}`}><Pencil size={15} /></button>{category.active && <button type="button" onClick={() => void archiveCategory(category)} aria-label={`Archive ${category.name}`}><Archive size={15} /></button>}</div></td></tr>)}</tbody></AdminTable>}
            </section>
          )}

          {tab === "inventory" && (
            <section className="admin-section">
              <div className="admin-section-heading"><div><h2>Inventory control</h2><p>Adjust available stock. Each change is recorded in the inventory ledger.</p></div><span className="admin-period-chip">{inventory.totalElements} active products</span></div>
              {loading ? <div className="admin-loading">Loading inventory…</div> : <AdminTable><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Low-stock threshold</th><th>Available quantity</th><th>Update</th></tr></thead><tbody>{inventory.content.map((product) => <tr key={product.id}><td><strong>{product.name}</strong><small className="admin-table-subtext">{product.brand}</small></td><td>{product.sku}</td><td>{product.category}</td><td>{product.lowStockThreshold}</td><td><input className="admin-number-input" aria-label={`Available stock for ${product.name}`} type="number" min="0" step="1" value={stockDrafts[product.id] ?? ""} onChange={(event) => setStockDrafts((current) => ({ ...current, [product.id]: event.target.value }))} /></td><td><button type="button" className="admin-small-button" disabled={savingStockId === product.id} onClick={() => void saveStock(product)}>{savingStockId === product.id ? "Saving…" : "Save stock"}</button></td></tr>)}</tbody></AdminTable>}
              {pageControls(inventory)}
            </section>
          )}

          {tab === "orders" && (
            <section className="admin-section">
              <div className="admin-section-heading"><div><h2>Order management</h2><p>Move confirmed orders through fulfillment.</p></div><span className="admin-period-chip">{orders.totalElements} total orders</span></div>
              {loading ? <div className="admin-loading">Loading orders…</div> : <AdminTable><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Next action</th></tr></thead><tbody>{orders.content.map((order) => <tr key={order.id}><td><strong>{order.orderNumber}</strong><small className="admin-table-subtext">{formatDate(order.createdAt)}</small></td><td><strong>{order.customerName}</strong><small className="admin-table-subtext">{order.customerEmail}</small></td><td>{order.itemCount}</td><td>{exactCurrency.format(order.total)}</td><td><span className={`admin-status ${order.status.toLowerCase()}`}>{order.status.toLowerCase()}</span></td><td>{nextOrderStatus[order.status] ? <button type="button" className="admin-small-button" onClick={() => void advanceOrder(order)}><Truck size={14} /> Mark {nextOrderStatus[order.status].toLowerCase()}</button> : <span className="admin-muted">No action</span>}</td></tr>)}</tbody></AdminTable>}
              {pageControls(orders)}
            </section>
          )}

          {tab === "customers" && (
            <section className="admin-section">
              <div className="admin-section-heading"><div><h2>Customer directory</h2><p>Customer accounts, order history, and lifetime value.</p></div><span className="admin-period-chip">{customers.totalElements} customers</span></div>
              <form className="admin-search-form" onSubmit={runCustomerSearch}><Search size={16} /><input aria-label="Search customers" placeholder="Search by name or email" value={customerSearchDraft} onChange={(event) => setCustomerSearchDraft(event.target.value)} /><button type="submit">Search</button></form>
              {loading ? <div className="admin-loading">Loading customers…</div> : <AdminTable><thead><tr><th>Customer</th><th>Email</th><th>Joined</th><th>Total orders</th><th>Lifetime spend</th></tr></thead><tbody>{customers.content.map((customer) => <tr key={customer.id}><td><strong>{customer.fullName}</strong></td><td>{customer.email}</td><td>{formatDate(customer.joinedAt)}</td><td>{customer.totalOrders}</td><td>{exactCurrency.format(customer.totalSpend)}</td></tr>)}</tbody></AdminTable>}
              {pageControls(customers)}
            </section>
          )}
        </main>
      </div>

      {productEditor && <div className="admin-modal-backdrop"><form className="admin-product-modal" onSubmit={(event) => void saveProduct(event)} role="dialog" aria-modal="true" aria-labelledby="product-editor-title"><div className="admin-modal-heading"><div><p className="admin-eyebrow">CATALOG MANAGEMENT</p><h2 id="product-editor-title">{productEditor.id ? "Edit product" : "Add a product"}</h2></div><button type="button" onClick={() => setProductEditor(null)} aria-label="Close product editor"><X size={19} /></button></div><div className="admin-product-form-grid"><label>Product name<input required maxLength={180} value={productEditor.name} onChange={(event) => setProductEditor((current) => current ? { ...current, name: event.target.value } : current)} /></label><label>SKU<input required maxLength={40} value={productEditor.sku} onChange={(event) => setProductEditor((current) => current ? { ...current, sku: event.target.value } : current)} /></label><label>Brand<input required maxLength={100} value={productEditor.brand} onChange={(event) => setProductEditor((current) => current ? { ...current, brand: event.target.value } : current)} /></label><label>Category<select required value={productEditor.categoryId} onChange={(event) => setProductEditor((current) => current ? { ...current, categoryId: event.target.value } : current)}><option value="">Select a category</option>{categories.filter((category) => category.active).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>Sale price<input required type="number" min="0" step=".01" value={productEditor.price} onChange={(event) => setProductEditor((current) => current ? { ...current, price: event.target.value } : current)} /></label><label>Original price<input required type="number" min="0" step=".01" value={productEditor.originalPrice} onChange={(event) => setProductEditor((current) => current ? { ...current, originalPrice: event.target.value } : current)} /></label><label>Available stock<input required type="number" min="0" step="1" value={productEditor.stockQuantity} onChange={(event) => setProductEditor((current) => current ? { ...current, stockQuantity: event.target.value } : current)} /></label><label className="admin-checkbox-label"><input type="checkbox" checked={productEditor.active} onChange={(event) => setProductEditor((current) => current ? { ...current, active: event.target.checked } : current)} /> Active in storefront</label><label className="admin-description-field">Description<textarea required maxLength={12000} rows={4} value={productEditor.description} onChange={(event) => setProductEditor((current) => current ? { ...current, description: event.target.value } : current)} /></label><div className="admin-image-upload"><span>Product images</span><label className="admin-upload-control"><ImagePlus size={18} /><span>Choose JPEG or PNG images</span><input type="file" accept="image/jpeg,image/png" multiple onChange={(event) => setSelectedFiles((current) => [...current, ...Array.from(event.target.files ?? [])].slice(0, 8 - (productEditor.imageUrls.length)))} /></label>{productEditor.imageUrls.length > 0 && <div className="admin-image-preview-list">{productEditor.imageUrls.map((url, index) => <div key={`${url}-${index}`}><img src={url} alt="" /><button type="button" aria-label={`Remove image ${index + 1}`} onClick={() => setProductEditor((current) => current ? { ...current, imageUrls: current.imageUrls.filter((_, imageIndex) => imageIndex !== index) } : current)}><X size={13} /></button></div>)}</div>}{selectedFiles.length > 0 && <p>{selectedFiles.map((file) => file.name).join(", ")}</p>}</div></div><div className="admin-form-actions"><button type="button" className="admin-secondary-button" onClick={() => setProductEditor(null)}>Cancel</button><button type="submit" className="admin-primary-button" disabled={saving}>{saving ? "Saving product…" : productEditor.id ? "Save changes" : "Create product"}</button></div></form></div>}
    </div>
  );
}
