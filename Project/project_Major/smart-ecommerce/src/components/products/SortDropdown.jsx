export default function SortDropdown({ sort, onChange }) {
  return <select aria-label="Sort products" value={sort} onChange={(event) => onChange(event.target.value)} className="rounded-lg border border-gray-300 px-4 py-2">
    <option value="newest">Newest</option>
    <option value="price_asc">Price: Low to High</option>
    <option value="price_desc">Price: High to Low</option>
    <option value="name">Product name</option>
  </select>;
}
