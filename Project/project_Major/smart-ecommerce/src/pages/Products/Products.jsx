import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import SearchBar from "../../components/products/SearchBar";
import SortDropdown from "../../components/products/SortDropdown";
import FilterSidebar from "../../components/products/FilterSidebar";
import ProductGrid from "../../components/products/ProductGrid";
import { getCategories, getProducts } from "../../services/productService";
import useRequest from "../../services/useRequest";

export default function Products() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "newest";
  const page = Number(params.get("page")) || 1;
  const [search, setSearch] = useState(query);
  const categories = useRequest(getCategories);
  const wishlistError = useSelector((state) => state.wishlist.error);
  const load = useCallback((signal) => getProducts({ q: query, category, sort, page }, signal), [query, category, sort, page]);
  const { loading, data, error } = useRequest(load);

  useEffect(() => { setSearch(query); }, [query]);
  useEffect(() => {
    if (search.trim() === query) return;
    const timer = setTimeout(() => {
      setParams((previous) => {
        const next = new URLSearchParams(previous);
        if (search.trim()) next.set("q", search.trim());
        else next.delete("q");
        next.delete("page");
        return next;
      }, { replace: true });
    }, 250);
    return () => clearTimeout(timer);
  }, [query, search, setParams]);

  function change(key, value) {
    const next = new URLSearchParams(params);
    if (key !== "page") next.delete("page");
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      <h1 className="mb-8 text-4xl font-bold">All Products</h1>
      <SearchBar search={search} setSearch={setSearch} />
      <div className="mb-6 flex justify-end"><SortDropdown sort={sort} onChange={(value) => change("sort", value)} /></div>
      <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div>
          <FilterSidebar categories={categories.data || []} category={category} onChange={(value) => change("category", value)} />
          {categories.error && <p role="alert" className="mt-3 text-red-700">{categories.error}</p>}
        </div>
        <div>
          {wishlistError && <p role="alert" className="mb-2 text-red-700">{wishlistError}</p>}
          {loading && <p role="status">Loading products…</p>}
          {error && <p role="alert" className="text-red-700">{error}</p>}
          {data && (data.products.length ? <ProductGrid products={data.products} /> : <p>No products match your search.</p>)}
          {(data?.hasMore || page > 1) && <nav aria-label="Product pages" className="mt-8 flex items-center gap-5">
            <button type="button" disabled={page <= 1} onClick={() => change("page", page - 1)} className="text-blue-700 disabled:text-gray-400">Previous</button>
            <span>Page {page}</span>
            <button type="button" disabled={!data?.hasMore} onClick={() => change("page", page + 1)} className="text-blue-700 disabled:text-gray-400">Next</button>
          </nav>}
        </div>
      </div>
    </section>
  );
}
