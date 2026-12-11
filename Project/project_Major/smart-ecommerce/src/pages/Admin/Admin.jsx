import { useCallback, useState } from "react";
import ManageProducts from "../../components/seller/ManageProducts";
import OrderList from "../../components/orders/OrderList";
import api, { errorMessage } from "../../services/api";
import useRequest from "../../services/useRequest";
import { getCategories } from "../../services/productService";
import { useSelector } from "react-redux";

function UserAccess({ user, self, onSaved }) {
  const [status, setStatus] = useState({});
  async function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus({ pending: true });
    try {
      const { data: result } = await api.patch(`/users/${user.id}`, {
        role: data.get("role"), active: data.has("active"),
      });
      onSaved(result.user);
      setStatus({ saved: true });
    } catch (error) {
      setStatus({ error: errorMessage(error) });
    }
  }

  return <li className="rounded-xl bg-white p-4 shadow-sm">
    <p className="break-words font-semibold">{user.name}</p>
    <p className="break-all text-sm text-slate-600">{user.email}</p>
    {self ? <p className="mt-2 text-sm">Your administrator account</p> :
      <form onSubmit={save} className="mt-3">
        <fieldset disabled={status.pending} className="flex flex-wrap items-end gap-4">
          <label className="text-sm">Role
            <select name="role" defaultValue={user.role} className="ml-2 rounded-lg border p-2">
              {["customer", "seller", "admin"].map((role) => <option key={role}>{role}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 py-2 text-sm"><input type="checkbox" name="active" defaultChecked={user.active} /> Active</label>
          <button type="submit" className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white">Save access</button>
        </fieldset>
        {status.saved && <p role="status" className="mt-2 text-sm text-green-800">Access updated.</p>}
        {status.error && <p role="alert" className="mt-2 text-sm text-red-700">{status.error}</p>}
      </form>}
  </li>;
}

function Users() {
  const self = useSelector((state) => state.auth.user.id);
  const [cursors, setCursors] = useState([null]);
  const [changes, setChanges] = useState({});
  const before = cursors.at(-1);
  const load = useCallback(async (signal) => (await api.get("/users", { params: { before }, signal })).data, [before]);
  const { data, error, loading } = useRequest(load);

  return <section className="space-y-4">
    <h2 className="text-2xl font-bold">User access</h2>
    {loading && <p role="status">Loading accounts…</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <ul className="grid gap-4 lg:grid-cols-2">
      {data?.users.map((user) => <UserAccess key={user.id} user={changes[user.id] || user} self={user.id === self}
        onSaved={(updated) => setChanges((current) => ({ ...current, [updated.id]: updated }))} />)}
    </ul>
    {(data?.hasMore || cursors.length > 1) && <nav aria-label="User pages" className="flex gap-5 text-blue-700">
      <button type="button" disabled={loading || cursors.length === 1} onClick={() => setCursors(cursors.slice(0, -1))}
        className="disabled:text-gray-400">Newer accounts</button>
      <button type="button" disabled={!data?.hasMore} onClick={() => setCursors([...cursors, data.users.at(-1).id])}
        className="disabled:text-gray-400">Older accounts</button>
    </nav>}
  </section>;
}

function Categories() {
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState({});
  const { data, loading, error } = useRequest(getCategories, revision);

  async function save(event, id) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = new FormData(form).get("name");
    setStatus({ pending: true });
    try {
      if (id) await api.put(`/categories/${id}`, { name });
      else {
        await api.post("/categories", { name });
        form.reset();
      }
      setRevision((value) => value + 1);
      setStatus({ message: "Category saved." });
    } catch (requestError) {
      setStatus({ error: errorMessage(requestError) });
    }
  }

  async function remove(category) {
    if (!window.confirm(`Delete the ${category.name} category?`)) return;
    setStatus({ pending: true });
    try {
      await api.delete(`/categories/${category.id}`);
      setRevision((value) => value + 1);
      setStatus({ message: "Category deleted." });
    } catch (requestError) {
      setStatus({ error: errorMessage(requestError) });
    }
  }

  return <section className="space-y-4">
    <h2 className="text-2xl font-bold">Product categories</h2>
    <form onSubmit={(event) => save(event)} className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm">
      <label className="block">New category<input name="name" maxLength={80} required className="mt-1 block rounded-lg border p-2" /></label>
      <button type="submit" disabled={status.pending} className="rounded-lg bg-blue-600 px-4 py-2 text-white">Add category</button>
    </form>
    {loading && <p role="status">Loading categories…</p>}
    {(error || status.error) && <p role="alert" className="text-red-700">{error || status.error}</p>}
    {status.message && <p role="status" className="text-green-800">{status.message}</p>}
    <div className="grid gap-4 md:grid-cols-2">
      {data?.map((category) => <form key={category.id} onSubmit={(event) => save(event, category.id)}
        className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm">
        <label className="block min-w-0">Category name
          <input name="name" defaultValue={category.name} maxLength={80} required className="mt-1 block w-full rounded-lg border p-2" />
        </label>
        <button type="submit" disabled={status.pending} className="px-2 py-2 text-blue-700">Save</button>
        <button type="button" disabled={status.pending} onClick={() => remove(category)} className="px-2 py-2 text-red-700">Delete</button>
      </form>)}
    </div>
  </section>;
}

export default function Admin() {
  const [tab, setTab] = useState("users");
  return <section className="mx-auto max-w-7xl px-6 py-16">
    <h1 className="mb-7 text-4xl font-bold">Admin Dashboard</h1>
    <div className="mb-8 flex flex-wrap gap-3">
      {["users", "products", "orders", "categories"].map((id) => <button type="button" key={id}
        aria-pressed={tab === id} onClick={() => setTab(id)}
        className={`rounded-lg border px-4 py-2 capitalize ${tab === id ? "bg-blue-600 text-white" : "text-blue-700"}`}>{id}</button>)}
    </div>
    {tab === "users" && <Users />}
    {tab === "products" && <ManageProducts />}
    {tab === "orders" && <OrderList scope="admin" />}
    {tab === "categories" && <Categories />}
  </section>;
}
