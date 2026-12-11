import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaShoppingCart, FaHeart, FaUserCircle } from "react-icons/fa";
import { logoutUser } from "../../redux/features/auth/authSlice";

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const cartCount = useSelector((state) => state.cart.cartItems.reduce((count, item) => count + item.quantity, 0));
  const wishlistCount = useSelector((state) => state.wishlist.items.length);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const links = [["Home", "/"], ["Products", "/products"], ["About", "/about"], ["Contact", "/contact"]];
  if (user?.role === "seller") links.push(["Seller", "/seller"]);
  if (user?.role === "admin") links.push(["Admin", "/admin"]);
  if (user) links.push(["Orders", "/orders"]);

  async function handleLogout() {
    setError("");
    setLoggingOut(true);
    try {
      await dispatch(logoutUser()).unwrap();
      navigate("/");
    } catch (message) {
      setError(message);
    } finally {
      setLoggingOut(false);
    }
  }

  function search(event) {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get("q").trim();
    navigate(query ? `/products?${new URLSearchParams({ q: query })}` : "/products");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav aria-label="Main navigation" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="text-3xl font-bold tracking-wide text-blue-600">Bazaar</Link>
        <form role="search" onSubmit={search} className="hidden lg:block lg:w-48 xl:w-64">
          <input type="search" maxLength={100} name="q" aria-label="Search marketplace" placeholder="Search products…" className="w-full rounded-[10px] border border-slate-300 px-4 py-2" />
        </form>
        <div className="order-last flex w-full flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-slate-700 lg:order-none lg:w-auto">
          {links.map(([label, path]) => <NavLink key={path} end className={({ isActive }) => isActive ? "font-semibold text-blue-600" : "hover:text-blue-600"} to={path}>{label}</NavLink>)}
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link aria-label={`Wishlist, ${wishlistCount} products`} to="/wishlist" className="relative rounded-full p-2 text-slate-600 hover:text-red-500">
            <FaHeart size={18} />
            {wishlistCount > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1.5 text-[10px] text-white">{wishlistCount}</span>}
          </Link>
          <Link aria-label={`Cart, ${cartCount} items`} to="/cart" className="relative rounded-full p-2 text-slate-600 hover:text-blue-600">
            <FaShoppingCart size={18} />
            {cartCount > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-blue-600 px-1.5 text-[10px] text-white">{cartCount}</span>}
          </Link>
          <Link to={user ? "/profile" : "/login"} aria-label={user ? "Profile" : "Login"} className="flex items-center gap-2 rounded-[10px] bg-blue-600 px-3 py-2 font-semibold text-white">
            <FaUserCircle /><span className="hidden sm:inline">{user ? "Profile" : "Login"}</span>
          </Link>
          {user && <button type="button" onClick={handleLogout} disabled={loggingOut} className="text-sm text-slate-700 hover:text-blue-600">{loggingOut ? "Signing out…" : "Logout"}</button>}
        </div>
      </nav>
      {error && <p role="alert" className="mx-auto max-w-7xl px-4 pb-2 text-red-700">{error}</p>}
    </header>
  );
}
