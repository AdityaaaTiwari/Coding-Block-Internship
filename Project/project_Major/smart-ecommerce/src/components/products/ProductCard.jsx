import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FaShoppingCart } from "react-icons/fa";
import { addToCart } from "../../redux/features/cart/cartSlice";
import { money } from "../../services/format";
import ProductImage from "./ProductImage";
import WishlistButton from "./WishlistButton";

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const quantity = useSelector((state) => state.cart.cartItems.find((item) => item.id === product.id)?.quantity ?? 0);
  const cartFull = useSelector((state) => state.cart.cartItems.length >= 50);
  return (
    <article className="overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link to={`/product/${product.id}`} aria-label={`View ${product.name}`}><ProductImage product={product} className="h-56 w-full object-cover" /></Link>
      <div className="p-5">
        <span className="text-sm font-semibold uppercase tracking-wide text-blue-600">{product.category}</span>
        <h3 className="mt-2 break-words text-xl font-semibold text-slate-900">{product.name}</h3>
        <p className="mt-3 text-sm text-slate-600">{product.stock ? `${product.stock} in stock` : "Out of stock"}</p>
        <p className="mt-4 text-2xl font-bold text-blue-600">{money(product.price)}</p>
        <div className="mt-5 flex gap-3">
          <button type="button" disabled={!product.stock || quantity >= Math.min(100, product.stock) || (cartFull && !quantity)}
            onClick={() => dispatch(addToCart(product))}
            className="flex flex-1 items-center justify-center gap-2 rounded-[10px] bg-blue-600 px-2 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
            <FaShoppingCart />{quantity ? `Add to Cart (${quantity})` : "Add to Cart"}
          </button>
          <WishlistButton id={product.id} />
        </div>
        <Link to={`/product/${product.id}`} className="mt-4 block text-sm font-semibold text-blue-600 hover:text-blue-700">View Details</Link>
      </div>
    </article>
  );
}
