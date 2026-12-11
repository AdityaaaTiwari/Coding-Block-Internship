import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import Home from "./pages/Home/Home";
import Products from "./pages/Products/Products";
import ProductDetails from "./pages/ProductDetails/ProductDetails";
import Cart from "./pages/Cart/Cart";
import Wishlist from "./pages/Wishlist/Wishlist";
import Checkout from "./pages/Checkout/Checkout";
import Orders from "./pages/Orders/Orders";
import Login from "./pages/Login/Login";
import Register from "./pages/Register/Register";
import Profile from "./pages/Profile/Profile";
import SellerDashboard from "./pages/SellerDashboard/SellerDashboard";
import Admin from "./pages/Admin/Admin";
import About from "./pages/About/About";
import Contact from "./pages/Contact/Contact";
import { restoreSession } from "./redux/features/auth/authSlice";
import { fetchWishlist } from "./redux/features/whislist/whislistSlice";

function Protected({ role, children }) {
  const { ready, user } = useSelector((state) => state.auth);
  const { pathname, search } = useLocation();
  if (!ready) return <p className="mx-auto max-w-7xl p-8" role="status">Checking your session…</p>;
  if (!user) return <Navigate to="/login" state={{ from: pathname + search }} replace />;
  if (role && user.role !== role) {
    return <div className="mx-auto max-w-7xl p-8">
      <h1 className="mb-3 text-2xl font-bold">{role === "seller" ? "Seller access required" : "Administrator access required"}</h1>
      <p>{role === "seller" ? "A marketplace administrator can enable seller access for your account." : "This dashboard is restricted to marketplace administrators."}</p>
      <Link to="/profile" className="mt-4 inline-block text-blue-600">Your account</Link>
    </div>;
  }
  return children;
}

export default function App() {
  const dispatch = useDispatch();
  const userId = useSelector((state) => state.auth.user?.id);
  useEffect(() => {
    const request = dispatch(restoreSession());
    return () => request.abort();
  }, [dispatch]);
  useEffect(() => {
    if (!userId) return;
    const request = dispatch(fetchWishlist(userId));
    return () => request.abort();
  }, [dispatch, userId]);

  return <>
    <Navbar />
    <main id="content">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/product/:id" element={<ProductDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/wishlist" element={<Protected><Wishlist /></Protected>} />
        <Route path="/checkout" element={<Protected><Checkout /></Protected>} />
        <Route path="/orders" element={<Protected><Orders /></Protected>} />
        <Route path="/orders/:id" element={<Protected><Orders /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/seller" element={<Protected role="seller"><SellerDashboard /></Protected>} />
        <Route path="/admin" element={<Protected role="admin"><Admin /></Protected>} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<div className="mx-auto max-w-7xl p-8">
          <h1 className="mb-4 text-3xl font-bold">Page not found</h1><Link to="/" className="text-blue-600">Go home</Link>
        </div>} />
      </Routes>
    </main>
    <Footer />
  </>;
}
