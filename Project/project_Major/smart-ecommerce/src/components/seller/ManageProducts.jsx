import { useState } from "react";
import ProductTable from "./ProductTable";
import ProductForm from "./ProductForm";
import { deleteProduct, getCategories, getManagedProducts } from "../../services/productService";
import { errorMessage } from "../../services/api";
import useRequest from "../../services/useRequest";

export default function ManageProducts({ onUpdate }) {
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [status, setStatus] = useState({});
  const products = useRequest(getManagedProducts, revision);
  const categories = useRequest(getCategories);

  function refresh(message) {
    setEditing(null);
    setDeleting(null);
    setStatus({ message });
    setRevision((value) => value + 1);
    onUpdate?.();
  }

  async function confirmDelete() {
    setStatus({ pending: true });
    try {
      await deleteProduct(deleting.id);
      refresh("Product deleted.");
    } catch (error) {
      setStatus({ error: errorMessage(error) });
    }
  }

  return <section className="space-y-5">
    <h2 className="text-2xl font-bold">Catalog and inventory</h2>
    {(products.loading || categories.loading) && <p role="status">Loading catalog…</p>}
    {(products.error || categories.error || status.error) && <p role="alert" className="text-red-700">{products.error || categories.error || status.error}</p>}
    {status.message && <p role="status" className="text-green-800">{status.message}</p>}
    {products.data && <ProductTable products={products.data} pending={status.pending}
      onEdit={(product) => { setDeleting(null); setEditing(product); }}
      onDelete={(product) => { setEditing(null); setDeleting(product); }} />}
    {deleting && <div className="rounded-lg border border-red-200 p-4">
      <p>Remove {deleting.name} from the catalog?</p>
      <div className="mt-2 flex gap-5">
        <button type="button" disabled={status.pending} onClick={confirmDelete} className="font-semibold text-red-700">Confirm delete</button>
        <button type="button" disabled={status.pending} onClick={() => setDeleting(null)}>Cancel</button>
      </div>
    </div>}
    {editing && <button type="button" onClick={() => refresh("Catalog reloaded.")} className="text-blue-700">Reload catalog</button>}
    {categories.data && !categories.data.length && <p>Create a category before listing a product.</p>}
    {categories.data && <ProductForm key={editing ? `edit-${editing.id}-${editing.version}` : "new"}
      product={editing} categories={categories.data} onCancel={() => setEditing(null)} onSaved={() => refresh("Product saved.")} />}
  </section>;
}
