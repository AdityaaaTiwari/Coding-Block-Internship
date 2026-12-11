import { useSelector } from "react-redux";
import { getProducts } from "../../services/productService";
import useRequest from "../../services/useRequest";
import ProductCard from "../products/ProductCard";

const latest = (signal) => getProducts({ limit: 4 }, signal);

export default function FeaturedProducts() {
  const { data, loading, error } = useRequest(latest);
  const wishlistError = useSelector((state) => state.wishlist.error);
  return <section className="bg-slate-50 py-20">
    <div className="mx-auto max-w-7xl px-6">
      <h2 className="text-center text-3xl font-bold sm:text-4xl">Latest products</h2>
      {loading && <p role="status" className="mt-6 text-center">Loading products…</p>}
      {(error || wishlistError) && <p role="alert" className="mt-6 text-center text-red-700">{error || wishlistError}</p>}
      {data?.products.length === 0 && <p className="mt-6 text-center text-slate-600">No products are listed yet.</p>}
      {data?.products.length > 0 && <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
        {data.products.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>}
    </div>
  </section>;
}
