import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { addToCart } from "../../redux/features/cart/cartSlice";
import ProductImage from "../../components/products/ProductImage";
import WishlistButton from "../../components/products/WishlistButton";
import { getProduct } from "../../services/productService";
import useRequest from "../../services/useRequest";
import { money } from "../../services/format";

export default function ProductDetails() {
  const dispatch = useDispatch();
  const { id } = useParams();
  const quantity = useSelector((state) => state.cart.cartItems.find((item) => String(item.id) === id)?.quantity ?? 0);
  const cartFull = useSelector((state) => state.cart.cartItems.length >= 50);
  const load = useCallback((signal) => getProduct(id, signal), [id]);
  const { data: product, loading, error } = useRequest(load);

  if (!product) return <div className="mx-auto max-w-7xl px-6 py-16">
    {loading ? <p role="status">Loading product…</p> : <p role="alert" className="text-red-700">{error}</p>}
    <Link to="/products" className="mt-4 inline-block text-blue-600">Back to Products</Link>
  </div>;

  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-2">
      <ProductImage product={product} className="aspect-square w-full rounded-2xl object-cover shadow-lg" />
      <div>
        <Link to={`/products?category=${product.category_id}`} className="font-semibold text-blue-600">{product.category}</Link>
        <h1 className="mt-3 break-words text-4xl font-bold">{product.name}</h1>
        {product.brand && <p className="mt-2 text-slate-600">{product.brand}</p>}
        <p className="mt-4 whitespace-pre-wrap break-words text-gray-600">{product.description}</p>
        <p className="mt-6 text-3xl font-bold text-blue-600">{money(product.price)}</p>
        <p className="mt-2 text-gray-600">{product.stock ? `${product.stock} in stock` : "Out of stock"}</p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" disabled={!product.stock || quantity >= Math.min(product.stock, 100) || (cartFull && !quantity)}
            onClick={() => dispatch(addToCart(product))} className="rounded-lg bg-blue-600 px-6 py-3 text-white disabled:opacity-50">
            {quantity ? `Add to Cart (${quantity})` : "Add to Cart"}
          </button>
          <WishlistButton id={product.id} showLabel />
        </div>
        <Link to="/products" className="mt-6 inline-block font-semibold text-blue-600">Back to Products</Link>
      </div>
    </section>
  );
}
