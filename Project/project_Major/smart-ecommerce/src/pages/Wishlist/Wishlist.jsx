import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import ProductGrid from "../../components/products/ProductGrid";
import { fetchWishlist } from "../../redux/features/whislist/whislistSlice";

export default function Wishlist() {
  const dispatch = useDispatch();
  const userId = useSelector((state) => state.auth.user.id);
  const { items, loading, error } = useSelector((state) => state.wishlist);
  return <section className="mx-auto max-w-7xl px-6 py-16">
    <h1 className="mb-8 text-4xl font-bold">Wishlist</h1>
    {loading && <p role="status">Loading wishlist…</p>}
    {error && <div className="mb-4" role="alert"><p className="text-red-700">{error}</p>
      <button type="button" onClick={() => dispatch(fetchWishlist(userId))} className="text-blue-600">Reload wishlist</button>
    </div>}
    {items.length > 0 && <ProductGrid products={items} />}
    {!items.length && !loading && !error && <p>Your wishlist is empty. <Link to="/products" className="text-blue-600">Browse products</Link></p>}
  </section>;
}
