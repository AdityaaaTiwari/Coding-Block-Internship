import { useState } from "react";
import DashboardCards from "../../components/seller/DashboardCards";
import ManageProducts from "../../components/seller/ManageProducts";
import OrderList from "../../components/orders/OrderList";
import api from "../../services/api";
import useRequest from "../../services/useRequest";

const loadStats = async (signal) => (await api.get("/seller/stats", { signal })).data;

export default function SellerDashboard() {
  const [tab, setTab] = useState("products");
  const [revision, setRevision] = useState(0);
  const { data, loading, error } = useRequest(loadStats, revision);
  const refresh = () => setRevision((value) => value + 1);
  return <section className="mx-auto max-w-7xl px-6 py-16">
    <h1 className="mb-8 text-4xl font-bold text-slate-900">Seller Dashboard</h1>
    {loading && <p role="status">Loading seller summary…</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {data && <DashboardCards stats={data} />}
    <div className="my-6 flex flex-wrap gap-4">
      {[["products", "Products"], ["orders", "Orders"]].map(([id, label]) =>
        <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
          className={`rounded-lg border px-4 py-2 ${tab === id ? "bg-blue-600 text-white" : "text-blue-700"}`}>{label}</button>)}
    </div>
    {tab === "products" ? <ManageProducts onUpdate={refresh} /> : <OrderList scope="seller" onUpdate={refresh} />}
  </section>;
}
