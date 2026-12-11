import { useState } from "react";
import { Link } from "react-router-dom";
import { updateOrderItem } from "../../services/orderService";
import { errorMessage } from "../../services/api";
import { money } from "../../services/format";

const actions = { processing: [["shipped", "Mark shipped"], ["cancelled", "Cancel item"]], shipped: [["delivered", "Mark delivered"]] };

export default function OrderCard({ order, detail = false, scope = "mine", onUpdate }) {
  const [status, setStatus] = useState({});
  const manage = scope !== "mine";
  const address = order.address;
  async function change(itemId, next) {
    if (next === "cancelled" && !window.confirm("Cancel this item and return its units to stock?")) return;
    setStatus({ pending: true });
    try {
      const item = await updateOrderItem(order.id, itemId, next);
      onUpdate(order.id, item);
      setStatus({ saved: true });
    } catch (error) {
      setStatus({ error: errorMessage(error) });
    }
  }

  const items = order.items;
  const subtotal = items.reduce((sum, item) => item.status === "cancelled" ? sum : sum + item.unit_price * item.quantity, 0);
  const shipping = subtotal ? Number(order.shipping) : 0;
  return <article className="space-y-4 rounded-2xl bg-white p-5 shadow-sm sm:p-6">
    <header className="flex flex-wrap justify-between gap-2">
      <div><h2 className="text-xl font-semibold">Order #{order.id}</h2>
        <time dateTime={order.created_at} className="text-sm text-slate-600">{new Date(order.created_at).toLocaleDateString()}</time>
      </div>
      {scope === "mine" && !detail && <Link className="font-semibold text-blue-700" to={`/orders/${order.id}`}>View order</Link>}
    </header>
    <ul className="divide-y divide-slate-100">
      {items.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div>
          <p className="break-words font-medium">{item.name} × {item.quantity}</p>
          <p className="text-sm capitalize text-slate-600">{item.status} · {money(item.unit_price * item.quantity)}</p>
        </div>
        {manage && <div className="flex flex-wrap gap-3">
          {actions[item.status]?.map(([value, label]) => <button type="button" key={value} disabled={status.pending}
            onClick={() => change(item.id, value)} className={value === "cancelled" ? "text-red-700" : "text-blue-700"}>{label}</button>)}
        </div>}
      </li>)}
    </ul>
    {status.error && <p role="alert" className="text-red-700">{status.error}</p>}
    {status.saved && <p role="status" className="text-green-800">Fulfillment updated.</p>}
    <div className="border-t border-slate-100 pt-4">
      <p className="font-semibold">{scope === "seller" ? "Seller item total" : "Order total"} {money(subtotal + shipping)}</p>
      {scope !== "seller" && <p className="text-sm text-slate-600">Includes {money(shipping)} shipping · Cash on delivery</p>}
    </div>
    {(detail || manage) && <div className="text-sm">
      <h3 className="font-semibold">Shipping address</h3>
      <address className="break-words not-italic text-slate-600">
        {address.name}<br />{address.line}, {address.city} {address.postal_code}<br />{address.email} · {address.phone}
      </address>
    </div>}
  </article>;
}
