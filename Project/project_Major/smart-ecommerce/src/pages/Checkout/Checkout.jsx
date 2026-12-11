import { useCallback, useMemo, useRef, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { removePurchased } from "../../redux/features/cart/cartSlice";
import { createOrder, quoteOrder } from "../../services/orderService";
import { errorMessage } from "../../services/api";
import { money } from "../../services/format";
import useRequest from "../../services/useRequest";

const fields = [
  ["name", "Full name", "text", "name", 100],
  ["email", "Email", "email", "email", 254],
  ["phone", "Phone number", "tel", "tel", 30],
  ["line", "Street address", "text", "street-address", 250],
  ["city", "City", "text", "address-level2", 100],
  ["postal_code", "Postal code", "text", "postal-code", 20],
];

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const cart = useSelector((state) => state.cart.cartItems);
  const items = useMemo(() => cart.map(({ id, quantity }) => ({ product_id: id, quantity })), [cart]);
  const [revision, setRevision] = useState(0);
  const load = useCallback(async (signal) => items.length ? quoteOrder(items, signal) : null, [items]);
  const { data: summary, loading, error: quoteError } = useRequest(load, revision);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const attempt = useRef(null);

  async function submit(event) {
    event.preventDefault();
    if (!summary || submitting) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const address = Object.fromEntries(Object.entries(fields).map(([field, value]) => [field, value.trim()]));
    const data = { items, address, expected_total: summary.total };
    const fingerprint = JSON.stringify({ items, address });
    if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, key: crypto.randomUUID() };
    setError("");
    setSubmitting(true);
    try {
      const order = await createOrder(data, attempt.current.key);
      dispatch(removePurchased(items));
      navigate(`/orders/${order.id}`, { replace: true, state: { confirmed: true } });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return <section className="mx-auto max-w-7xl px-6 py-16">
    <h1 className="mb-10 text-4xl font-bold sm:text-5xl">Checkout</h1>
    {!items.length ? <p>Your cart is empty. <Link className="text-blue-600" to="/products">Continue shopping</Link></p> :
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-5 shadow-lg sm:p-8">
          <h2 className="text-2xl font-bold">Shipping details</h2>
          <fieldset disabled={submitting} className="space-y-4">
            {fields.map(([name, label, type, autoComplete, maxLength]) => <label className="block" key={name}>
              <span className="mb-1 block text-sm font-medium">{label}</span>
              <input name={name} type={type} autoComplete={autoComplete} required maxLength={maxLength}
                defaultValue={name === "name" || name === "email" ? user[name] : undefined}
                className="w-full rounded-lg border border-slate-300 p-3" />
            </label>)}
          </fieldset>
          <p className="text-sm text-slate-600">Payment method: cash on delivery.</p>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button type="submit" disabled={!summary || submitting}
            className="w-full rounded-xl bg-blue-600 py-4 text-white hover:bg-blue-700 disabled:opacity-50">
            {submitting ? "Placing order…" : "Place Order"}
          </button>
        </form>
        <div className="rounded-2xl bg-white p-5 shadow-lg sm:p-8">
          <h2 className="mb-6 text-2xl font-bold">Order summary</h2>
          {loading && <p role="status">Checking prices and availability…</p>}
          {quoteError && <p role="alert" className="text-red-700">{quoteError}</p>}
          {summary && <>
            {summary.items.map((item) => <div key={item.id} className="mb-3 flex justify-between gap-4">
              <span>{item.name} × {item.quantity}</span><span>{money(item.price * item.quantity)}</span>
            </div>)}
            <hr className="my-5" />
            <div className="flex justify-between"><span>Subtotal</span><span>{money(summary.subtotal)}</span></div>
            <div className="mt-2 flex justify-between"><span>Shipping</span><span>{summary.shipping ? money(summary.shipping) : "Free"}</span></div>
            <div className="mt-4 flex justify-between gap-4 text-xl font-bold"><span>Total due on delivery</span><span>{money(summary.total)}</span></div>
          </>}
          <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-blue-600">
            {!submitting && <Link to="/cart">Edit cart</Link>}
            <button type="button" disabled={loading || submitting} onClick={() => { setError(""); setRevision(revision + 1); }}>Refresh order summary</button>
          </div>
        </div>
      </div>}
  </section>;
}
