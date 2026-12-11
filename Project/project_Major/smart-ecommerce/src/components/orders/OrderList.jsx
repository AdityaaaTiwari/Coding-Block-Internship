import { useCallback, useState } from "react";
import { getOrders } from "../../services/orderService";
import useRequest from "../../services/useRequest";
import OrderCard from "./OrderCard";

export default function OrderList({ scope = "mine", onUpdate }) {
  const [cursors, setCursors] = useState([null]);
  const [updates, setUpdates] = useState({});
  const before = cursors.at(-1);
  const load = useCallback((signal) => getOrders({ scope, before }, signal), [scope, before]);
  const { loading, data, error } = useRequest(load);

  return <section className="space-y-4">
    {loading && <p role="status">Loading orders…</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {data && !data.orders.length && <p>No orders to display.</p>}
    {data?.orders.map((order) => <OrderCard key={order.id} scope={scope}
      order={{ ...order, items: order.items.map((item) => updates[item.id] || item) }}
      onUpdate={(_orderId, item) => {
        setUpdates((current) => ({ ...current, [item.id]: item }));
        onUpdate?.();
      }} />)}
    {(data?.hasMore || cursors.length > 1) && <nav aria-label="Order pages" className="flex gap-6 text-blue-700">
      <button type="button" disabled={loading || cursors.length === 1} className="disabled:text-gray-400"
        onClick={() => setCursors(cursors.slice(0, -1))}>Newer orders</button>
      <button type="button" disabled={!data?.hasMore} className="disabled:text-gray-400"
        onClick={() => setCursors([...cursors, data.orders.at(-1).id])}>Older orders</button>
    </nav>}
  </section>;
}
