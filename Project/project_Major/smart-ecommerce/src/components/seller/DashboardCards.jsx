import { money } from "../../services/format";

export default function DashboardCards({ stats }) {
  return <div className="mb-8 grid gap-4 sm:grid-cols-3">
    {[["Active products", stats.products], ["Orders to fulfill", stats.open_orders], ["Delivered item value", money(stats.delivered_value)]].map(([label, value]) =>
      <div className="rounded-2xl bg-white p-4 shadow-sm" key={label}>
        <h2 className="text-sm font-semibold text-gray-500">{label}</h2><p className="mt-2 text-2xl font-bold">{value}</p>
      </div>)}
  </div>;
}
