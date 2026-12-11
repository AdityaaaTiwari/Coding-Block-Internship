import { Link } from "react-router-dom";
import { FaLaptop, FaTshirt, FaHome, FaBook, FaFootballBall, FaShoppingBasket, FaBoxOpen } from "react-icons/fa";
import { GiLipstick, GiToyMallet } from "react-icons/gi";
import { getCategories } from "../../services/productService";
import useRequest from "../../services/useRequest";

const icons = new Map([
  ["electronics", FaLaptop], ["fashion", FaTshirt], ["home", FaHome], ["books", FaBook],
  ["sports", FaFootballBall], ["grocery", FaShoppingBasket], ["beauty", GiLipstick], ["toys", GiToyMallet],
]);

export default function Categories() {
  const { data = [], loading, error } = useRequest(getCategories);
  return <section className="bg-white py-20">
    <div className="mx-auto max-w-7xl px-6">
      <h2 className="text-center text-3xl font-bold text-slate-900 sm:text-4xl">Shop by Category</h2>
      {loading && <p role="status" className="mt-6 text-center">Loading categories…</p>}
      {error && <p role="alert" className="mt-6 text-center text-red-700">{error}</p>}
      {!error && !loading && !data.length && <p className="mt-6 text-center">No categories are available yet.</p>}
      <div className="mt-12 grid grid-cols-2 gap-6 md:grid-cols-4 lg:grid-cols-8">
        {data.map(({ id, name }) => {
          const Icon = icons.get(name.toLowerCase()) || FaBoxOpen;
          return <Link key={id} to={`/products?category=${id}`}
            className="flex flex-col items-center rounded-[12px] border border-slate-200 bg-slate-50 p-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <Icon size={35} className="mb-4 text-blue-600" />
            <span className="break-all font-semibold text-slate-700">{name}</span>
          </Link>;
        })}
      </div>
    </div>
  </section>;
}
