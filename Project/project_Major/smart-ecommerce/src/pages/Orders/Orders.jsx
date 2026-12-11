import { useCallback } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import OrderList from "../../components/orders/OrderList";
import OrderCard from "../../components/orders/OrderCard";
import { getOrder } from "../../services/orderService";
import useRequest from "../../services/useRequest";

function Detail({ id }) {
  const { state } = useLocation();
  const load = useCallback((signal) => getOrder(id, signal), [id]);
  const { data, error, loading } = useRequest(load);
  return <>
    <Link to="/orders" className="mb-5 inline-block font-semibold text-blue-600">Back to order history</Link>
    {loading && <p role="status">Loading order…</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {data && <>
      {state?.confirmed && <p role="status" className="mb-4 font-semibold text-green-800">Order confirmed. Payment is due on delivery.</p>}
      <OrderCard order={data} detail />
    </>}
  </>;
}

export default function Orders() {
  const { id } = useParams();
  return <section className="mx-auto max-w-5xl px-6 py-16">
    <h1 className="mb-8 text-4xl font-bold">{id ? "Order details" : "Order history"}</h1>
    {id ? <Detail id={id} /> : <OrderList />}
  </section>;
}
