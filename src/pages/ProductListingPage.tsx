import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/client";
import { getBrands, getProducts, mapProduct, type CategoryDto, type PageResponse, type ProductSummaryDto } from "../api/services";
import { ProductCard } from "../components/ProductCard";
import type { Product } from "../data/products";

type SortOrder = "popular" | "newest" | "price-asc" | "price-desc";
const pageSize = 12;
const ratingOptions = [4, 3, 2, 1];

export default function ProductListingPage({
  cart,
  onAdd,
  categories,
}: {
  cart: Record<number, number>;
  onAdd: (product: Product) => void;
  categories: CategoryDto[];
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category") ?? "";
  const search = searchParams.get("search") ?? "";
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [brands, setBrands] = useState<string[]>([]);
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);
  const [brandError, setBrandError] = useState("");
  const [brandRetry, setBrandRetry] = useState(0);
  const [minimumRating, setMinimumRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<SortOrder>("popular");
  const [page, setPage] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [result, setResult] = useState<PageResponse<ProductSummaryDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const categoryId = categories.find((item) => item.name === category)?.id;
  const sortBy = sort === "popular" ? "reviewCount" : sort === "newest" ? "createdAt" : "price";
  const direction = sort === "price-asc" ? "asc" : "desc";
  const min = minPrice === "" ? undefined : Number(minPrice);
  const max = maxPrice === "" ? undefined : Number(maxPrice);

  useEffect(() => {
    setPage(0);
    setBrands([]);
    setMinimumRating(0);
    setInStockOnly(false);
    setMinPrice("");
    setMaxPrice("");
  }, [category, search]);

  useEffect(() => {
    let active = true;
    getBrands()
      .then((brands) => { if (active) { setAvailableBrands(brands); setBrandError(""); } })
      .catch((cause) => { if (active) setBrandError(getApiErrorMessage(cause)); });
    return () => { active = false; };
  }, [brandRetry]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getProducts({
      q: search || undefined,
      categoryId,
      brand: brands.length ? brands : undefined,
      minPrice: min,
      maxPrice: max,
      minimumRating: minimumRating || undefined,
      inStock: inStockOnly,
      page,
      size: pageSize,
      sortBy,
      direction,
    })
      .then((response) => { if (active) setResult(response); })
      .catch((cause) => { if (active) setError(getApiErrorMessage(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [brands, categoryId, direction, inStockOnly, max, min, minimumRating, page, retry, search, sortBy]);

  const products = useMemo(() => result?.content?.map(mapProduct) ?? [], [result]);
  const total = result?.totalElements ?? 0;
  const pageCount = result?.totalPages ?? 0;
  const activeFilters = brands.length + (minimumRating ? 1 : 0) + (inStockOnly ? 1 : 0) +
    (category ? 1 : 0) + (minPrice || maxPrice ? 1 : 0);

  const toggleBrand = (brand: string) => {
    setBrands((current) => current.includes(brand) ? current.filter((value) => value !== brand) : [...current, brand]);
    setPage(0);
  };

  const clearFilters = () => {
    setMinPrice("");
    setMaxPrice("");
    setBrands([]);
    setMinimumRating(0);
    setInStockOnly(false);
    setSort("popular");
    setPage(0);
    setSearchParams({});
  };

  const filterPanel = (
    <>
      <div className="filter-heading"><h2>Filters</h2>{activeFilters > 0 && <button className="filter-clear" onClick={clearFilters}>Clear all</button>}</div>
      <fieldset className="filter-group">
        <legend>Department</legend>
        <label className="filter-option"><input type="radio" name="department" checked={!category} onChange={() => { setSearchParams(search ? { search } : {}); setPage(0); }} />All departments</label>
        {categories.map((item) => <label className="filter-option" key={item.id}><input type="radio" name="department" checked={category === item.name} onChange={() => { setSearchParams({ ...(search ? { search } : {}), category: item.name }); setPage(0); }} />{item.name}</label>)}
      </fieldset>
      <fieldset className="filter-group"><legend>Price</legend><div className="price-filter">
        <label><span className="sr-only">Minimum price</span><span>₹</span><input type="number" min="0" placeholder="Min" value={minPrice} onChange={(event) => { setMinPrice(event.target.value); setPage(0); }} /></label><span>to</span>
        <label><span className="sr-only">Maximum price</span><span>₹</span><input type="number" min="0" placeholder="Max" value={maxPrice} onChange={(event) => { setMaxPrice(event.target.value); setPage(0); }} /></label>
      </div></fieldset>
      <fieldset className="filter-group"><legend>Brand</legend>
        {brandError ? <span className="filter-help" role="alert">{brandError} <button className="filter-clear" onClick={() => setBrandRetry((value) => value + 1)}>Retry</button></span> :
          availableBrands.length ? availableBrands.map((brand) => <label className="filter-option" key={brand}><input type="checkbox" checked={brands.includes(brand)} onChange={() => toggleBrand(brand)} />{brand}</label>) : <span className="filter-help">Loading brands…</span>}
      </fieldset>
      <fieldset className="filter-group"><legend>Customer rating</legend>
        {ratingOptions.map((rating) => <label className="filter-option rating-filter-option" key={rating}><input type="radio" name="rating" checked={minimumRating === rating} onChange={() => { setMinimumRating(rating); setPage(0); }} /><span className="stars">{"★".repeat(rating)}<span className="muted-stars">{"☆".repeat(5 - rating)}</span></span><span>& up</span></label>)}
        {minimumRating > 0 && <button className="filter-clear rating-clear" onClick={() => setMinimumRating(0)}>Any rating</button>}
      </fieldset>
      <fieldset className="filter-group"><legend>Availability</legend><label className="filter-option"><input type="checkbox" checked={inStockOnly} onChange={(event) => { setInStockOnly(event.target.checked); setPage(0); }} />In stock</label></fieldset>
    </>
  );

  return (
    <main className="page-width listing-page">
      <div className="results-intro"><h1>{search ? <>Results for <strong>“{search}”</strong></> : category || "Shop all products"}</h1><span>{total === 0 ? 0 : page * pageSize + 1}–{Math.min((page + 1) * pageSize, total)} of {total} results</span></div>
      <div className="listing-layout">
        <aside className="filter-sidebar">{filterPanel}</aside>
        <section className="listing-results" aria-label="Product results">
          <div className="listing-toolbar"><button className="mobile-filter-button" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={15} /> Filters{activeFilters > 0 && <span>{activeFilters}</span>}</button>
            <label className="sort-control"><span>Sort by</span><select value={sort} onChange={(event) => { setSort(event.target.value as SortOrder); setPage(0); }}><option value="popular">Popularity</option><option value="newest">Newest arrivals</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
          </div>
          {category && <div className="search-context"><span>{category}</span><button onClick={() => setSearchParams(search ? { search } : {})} aria-label="Clear category filter"><X size={14} /></button></div>}
          {error ? <div className="api-error" role="alert">{error}<button onClick={() => setRetry((current) => current + 1)}>Try again</button></div> :
            loading ? <div className="product-grid listing-grid">{Array.from({ length: 6 }, (_, index) => <div className="skeleton-card" key={index}><div className="skeleton skeleton-image" /><div className="skeleton-lines"><div className="skeleton skeleton-title" /><div className="skeleton skeleton-price" /></div></div>)}</div> :
              products.length ? <div className="product-grid listing-grid">{products.map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} quantity={cart[product.id]} />)}</div> :
                <div className="empty-state listing-empty"><SlidersHorizontal size={22} /><h3>No products match those filters</h3><p>Try widening your price range or clearing a filter to see more good finds.</p><button className="text-link" onClick={clearFilters}>Clear all filters</button></div>}
          {pageCount > 1 && <nav className="pagination" aria-label="Product pages"><button aria-label="Previous page" disabled={page === 0} onClick={() => { setPage((current) => current - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}><ChevronLeft size={17} /></button>
            {Array.from({ length: pageCount }, (_, index) => index).map((pageNumber) => <button key={pageNumber} className={page === pageNumber ? "active" : ""} aria-current={page === pageNumber ? "page" : undefined} onClick={() => { setPage(pageNumber); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{pageNumber + 1}</button>)}
            <button aria-label="Next page" disabled={page >= pageCount - 1} onClick={() => { setPage((current) => current + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}><ChevronRight size={17} /></button></nav>}
        </section>
      </div>
      {filtersOpen && <div className="filter-modal"><button className="filter-backdrop" onClick={() => setFiltersOpen(false)} aria-label="Close filters" /><aside className="filter-drawer"><div className="filter-drawer-top"><h2>Refine your finds</h2><button onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X size={20} /></button></div><div className="filter-drawer-content">{filterPanel}</div><button className="filter-apply" onClick={() => setFiltersOpen(false)}>Show {total} finds</button></aside></div>}
    </main>
  );
}
