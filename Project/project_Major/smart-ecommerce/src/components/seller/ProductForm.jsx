import { useState } from "react";
import { createProduct, updateProduct } from "../../services/productService";
import { errorMessage } from "../../services/api";

const fields = [
  { name: "name", label: "Product name", required: true, maxLength: 150 },
  { name: "brand", label: "Brand", maxLength: 100 },
  { name: "price", label: "Price in INR", required: true, type: "number", min: "0.01", max: "99999999.99", step: "0.01" },
  { name: "stock", label: "Units in stock", required: true, type: "number", min: 0, max: 1000000 },
  { name: "image", label: "HTTPS image URL", type: "url", maxLength: 2048 },
];

export default function ProductForm({ categories, product, onSaved, onCancel }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setPending(true);
    setError("");
    try {
      if (product) await updateProduct(product.id, { ...data, version: product.version });
      else await createProduct(data);
      form.reset();
      onSaved();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setPending(false);
    }
  }

  return <div className="rounded-2xl bg-white p-6 shadow-lg">
    <h2 className="mb-6 text-2xl font-bold">{product ? "Edit product" : "Add new product"}</h2>
    <form onSubmit={submit}>
      <fieldset disabled={pending} className="grid gap-5 md:grid-cols-2">
        {fields.map(({ label, name, ...props }) => <label className="block min-w-0" key={name}>{label}
          <input name={name} {...props} defaultValue={product?.[name] ?? ""} className="mt-1 w-full rounded-lg border p-3" />
        </label>)}
        <label className="block">Category
          <select name="category_id" required defaultValue={product?.category_id ?? ""} className="mt-1 w-full rounded-lg border p-3">
            <option value="">Choose a category</option>
            {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="block md:col-span-2">Description
          <textarea name="description" rows={3} maxLength={5000} defaultValue={product?.description || ""} className="mt-1 w-full rounded-lg border p-3" />
        </label>
        {error && <p role="alert" className="text-red-700 md:col-span-2">{error}</p>}
        <div className="flex flex-wrap gap-4 md:col-span-2">
          <button type="submit" disabled={!categories.length} className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700 disabled:opacity-50">
            {pending ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
          {product && <button type="button" onClick={onCancel} className="rounded-lg border px-5 py-3">Cancel edit</button>}
        </div>
      </fieldset>
    </form>
  </div>;
}
