import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { ProductCard } from "../components/ProductCard";
import { categories, products, type Category, type Product } from "../data/products";

type SortOrder = "popular" | "newest" | "price-asc" | "price-desc";

const pageSize = 6;
const ratingOptions = [4, 3, 2, 1];
const newestFirst = (first: Product, second: Product) =>
  new Date(second.createdAt ?? 0).getTime() - new Date(first.createdAt ?? 0).getTime();

export default function ProductListingPage({
  cart,
  onAdd,
}: {
  cart: Record<number, number>;
  onAdd: (product: Product) => void;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [category, setCategory] = useState(searchParams.get("category") ?? "All departments");
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [brands, setBrands] = useState<string[]>([]);
  const [minimumRating, setMinimumRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<SortOrder>("popular");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setCategory(searchParams.get("category") ?? "All departments");
    setSearch(searchParams.get("search") ?? "");
    setMinPrice("");
    setMaxPrice("");
    setBrands([]);
    setMinimumRating(0);
    setInStockOnly(false);
    setSort("popular");
    setPage(1);
    window.scrollTo({ top: 0 });
  }, [searchParams]);

  const availableBrands = useMemo(
    () => [...new Set(products.map((product) => product.brand).filter((brand): brand is string => Boolean(brand)))].sort(),
    [],
  );

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    const lowerPrice = minPrice === "" ? 0 : Number(minPrice);
    const upperPrice = maxPrice === "" ? Number.POSITIVE_INFINITY : Number(maxPrice);
    const filtered = products.filter((product) => {
      const matchesSearch =
        !term || `${product.title} ${product.brand ?? ""} ${product.category}`.toLowerCase().includes(term);
      const matchesCategory = category === "All departments" || product.category === category;
      const matchesPrice = product.price >= lowerPrice && product.price <= upperPrice;
      const matchesBrand = brands.length === 0 || brands.includes(product.brand ?? "");
      const matchesRating = minimumRating === 0 || product.rating >= minimumRating;
      const matchesAvailability = !inStockOnly || (product.stock ?? 0) > 0;
      return matchesSearch && matchesCategory && matchesPrice && matchesBrand && matchesRating && matchesAvailability;
    });

    switch (sort) {
      case "price-asc":
        return filtered.sort((first, second) => first.price - second.price);
      case "price-desc":
        return filtered.sort((first, second) => second.price - first.price);
      case "newest":
        return filtered.sort(newestFirst);
      default:
        return filtered.sort((first, second) => second.reviewCount - first.reviewCount);
    }
  }, [brands, category, inStockOnly, maxPrice, minPrice, minimumRating, search, sort]);

  const pageCount = Math.ceil(filteredProducts.length / pageSize);
  const visibleProducts = filteredProducts.slice((page - 1) * pageSize, page * pageSize);
  const activeFilters = brands.length + (minimumRating ? 1 : 0) + (inStockOnly ? 1 : 0) +
    (category !== "All departments" ? 1 : 0) + (minPrice || maxPrice ? 1 : 0);

  useEffect(() => {
    if (page > pageCount && pageCount > 0) setPage(pageCount);
  }, [page, pageCount]);

  const toggleBrand = (brand: string) => {
    setBrands((current) => current.includes(brand) ? current.filter((value) => value !== brand) : [...current, brand]);
    setPage(1);
  };

  const clearFilters = () => {
    setCategory("All departments");
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    setBrands([]);
    setMinimumRating(0);
    setInStockOnly(false);
    setSort("popular");
    setPage(1);
    setSearchParams({});
  };

  const filterPanel = (
    <>
      <div className="filter-heading">
        <h2>Filters</h2>
        {activeFilters > 0 && <button className="filter-clear" onClick={clearFilters}>Clear all</button>}
      </div>
      <fieldset className="filter-group">
        <legend>Department</legend>
        <label className="filter-option"><input type="radio" name="department" checked={category === "All departments"} onChange={() => { setCategory("All departments"); setPage(1); }} />All departments</label>
        {categories.map((item) => (
          <label className="filter-option" key={item.name}>
            <input type="radio" name="department" checked={category === item.name} onChange={() => { setCategory(item.name as Category); setPage(1); }} />
            {item.name}
          </label>
        ))}
      </fieldset>
      <fieldset className="filter-group">
        <legend>Price</legend>
        <div className="price-filter">
          <label><span className="sr-only">Minimum price</span><span>$</span><input type="number" min="0" placeholder="Min" value={minPrice} onChange={(event) => { setMinPrice(event.target.value); setPage(1); }} /></label>
          <span>to</span>
          <label><span className="sr-only">Maximum price</span><span>$</span><input type="number" min="0" placeholder="Max" value={maxPrice} onChange={(event) => { setMaxPrice(event.target.value); setPage(1); }} /></label>
        </div>
      </fieldset>
      <fieldset className="filter-group">
        <legend>Brand</legend>
        {availableBrands.map((brand) => (
          <label className="filter-option" key={brand}>
            <input type="checkbox" checked={brands.includes(brand)} onChange={() => toggleBrand(brand)} />
            {brand}
          </label>
        ))}
      </fieldset>
      <fieldset className="filter-group">
        <legend>Customer rating</legend>
        {ratingOptions.map((rating) => (
          <label className="filter-option rating-filter-option" key={rating}>
            <input type="radio" name="rating" checked={minimumRating === rating} onChange={() => { setMinimumRating(rating); setPage(1); }} />
            <span className="stars">{"★".repeat(rating)}<span className="muted-stars">{"☆".repeat(5 - rating)}</span></span>
            <span>& up</span>
          </label>
        ))}
        {minimumRating > 0 && <button className="filter-clear rating-clear" onClick={() => setMinimumRating(0)}>Any rating</button>}
      </fieldset>
      <fieldset className="filter-group">
        <legend>Availability</legend>
        <label className="filter-option"><input type="checkbox" checked={inStockOnly} onChange={(event) => { setInStockOnly(event.target.checked); setPage(1); }} />In stock</label>
      </fieldset>
    </>
  );

  return (
    <main className="page-width listing-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>Shop all</span></nav>
      <div className="listing-title">
        <div><p className="eyebrow">FIND YOUR NEXT FAVORITE</p><h1>{search ? `Results for “${search}”` : category === "All departments" ? "Shop all good things" : category}</h1><p>Thoughtful picks for the way you live, work, and unwind.</p></div>
        <span className="result-count">{filteredProducts.length} {filteredProducts.length === 1 ? "find" : "finds"}</span>
      </div>
      <div className="listing-layout">
        <aside className="filter-sidebar">{filterPanel}</aside>
        <section className="listing-results" aria-label="Product results">
          <div className="listing-toolbar">
            <button className="mobile-filter-button" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={15} /> Filters{activeFilters > 0 && <span>{activeFilters}</span>}</button>
            <span className="desktop-result-count">Showing {filteredProducts.length === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredProducts.length)} of {filteredProducts.length} finds</span>
            <label className="sort-control"><span>Sort by</span><select value={sort} onChange={(event) => { setSort(event.target.value as SortOrder); setPage(1); }}><option value="popular">Popularity</option><option value="newest">Newest arrivals</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
          </div>
          {(search || category !== "All departments") && (
            <div className="search-context">
              <span>{category !== "All departments" ? category : `Search: ${search}`}</span>
              <button onClick={() => { setCategory("All departments"); setSearch(""); setSearchParams({}); setPage(1); }} aria-label="Clear search and category"><X size={14} /></button>
            </div>
          )}
          {visibleProducts.length ? (
            <div className="product-grid listing-grid">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} quantity={cart[product.id]} />)}</div>
          ) : (
            <div className="empty-state listing-empty"><SlidersHorizontal size={22} /><h3>No products match those filters</h3><p>Try widening your price range or clearing a filter to see more good finds.</p><button className="text-link" onClick={clearFilters}>Clear all filters</button></div>
          )}
          {pageCount > 1 && (
            <nav className="pagination" aria-label="Product pages">
              <button aria-label="Previous page" disabled={page === 1} onClick={() => { setPage((current) => current - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}><ChevronLeft size={17} /></button>
              {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => <button key={pageNumber} className={page === pageNumber ? "active" : ""} aria-current={page === pageNumber ? "page" : undefined} onClick={() => { setPage(pageNumber); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{pageNumber}</button>)}
              <button aria-label="Next page" disabled={page === pageCount} onClick={() => { setPage((current) => current + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}><ChevronRight size={17} /></button>
            </nav>
          )}
        </section>
      </div>
      {filtersOpen && (
        <div className="filter-modal">
          <button className="filter-backdrop" onClick={() => setFiltersOpen(false)} aria-label="Close filters" />
          <aside className="filter-drawer"><div className="filter-drawer-top"><h2>Refine your finds</h2><button onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X size={20} /></button></div><div className="filter-drawer-content">{filterPanel}</div><button className="filter-apply" onClick={() => setFiltersOpen(false)}>Show {filteredProducts.length} finds</button></aside>
        </div>
      )}
    </main>
  );
}
