export default function FilterSidebar({ categories, category, onChange }) {
  return <aside className="h-fit rounded-xl bg-white p-5 shadow">
    <h2 className="mb-4 text-xl font-bold">Filters</h2>
    <fieldset className="flex flex-wrap gap-3 lg:flex-col">
      <legend className="sr-only">Category</legend>
      {[{ id: "", name: "All categories" }, ...categories].map(({ id, name }) => (
        <label key={id} className="flex items-center gap-2">
          <input type="radio" name="category" checked={category === String(id)} onChange={() => onChange(String(id))} />
          {name}
        </label>
      ))}
    </fieldset>
  </aside>;
}
