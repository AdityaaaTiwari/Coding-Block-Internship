import { Link } from "react-router-dom";
import { money } from "../../services/format";

export default function ProductTable({ products, onEdit, onDelete, pending }) {
  if (!products.length) return <p className="rounded-2xl bg-white p-5 shadow-sm">No active products.</p>;
  return <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
    <table className="w-full text-sm">
      <thead className="bg-slate-100"><tr>
        {["Product", "Price", "Stock", "Actions"].map((label) => <th key={label} scope="col" className="px-4 py-3 text-left">{label}</th>)}
      </tr></thead>
      <tbody>
        {products.map((product) => <tr key={product.id} className="border-t border-slate-100">
          <td className="px-4 py-3 font-semibold"><Link to={`/product/${product.id}`} className="text-blue-700">{product.name}</Link></td>
          <td className="px-4 py-3">{money(product.price)}</td>
          <td className="px-4 py-3">{product.stock}</td>
          <td className="px-4 py-3">
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={pending} onClick={() => onEdit(product)} className="text-blue-700">Edit</button>
              <button type="button" disabled={pending} onClick={() => onDelete(product)} className="text-red-700">Delete</button>
            </div>
          </td>
        </tr>)}
      </tbody>
    </table>
  </div>;
}
