import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { FaHeart } from "react-icons/fa";
import { changeWishlist } from "../../redux/features/whislist/whislistSlice";

export default function WishlistButton({ id, showLabel = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const user = useSelector((state) => state.auth.user);
  const { items, loading, mutations, error } = useSelector((state) => state.wishlist);
  const saved = items.some((item) => item.id === id);
  const label = saved ? "Remove from wishlist" : "Add to wishlist";
  function toggle() {
    if (!user) {
      navigate("/login", { state: { from: pathname + search } });
      return;
    }
    dispatch(changeWishlist({ id, remove: saved }));
  }
  return <>
    <button type="button" aria-pressed={saved} aria-label={label} title={label}
      disabled={loading || Boolean(mutations[id])} onClick={toggle}
      className={`flex items-center gap-2 rounded-[10px] border p-3 disabled:opacity-50 ${saved ? "border-red-200 bg-red-50 text-red-500" : "border-slate-200 text-slate-600 hover:text-red-500"}`}>
      <FaHeart />{showLabel && label}
    </button>
    {showLabel && error && <p className="text-red-700" role="alert">{error}</p>}
  </>;
}
