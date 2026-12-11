import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { updateProfile } from "../../redux/features/auth/authSlice";

export default function Profile() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [status, setStatus] = useState({});
  async function submit(event) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("name");
    setStatus({ saving: true });
    try {
      await dispatch(updateProfile({ name })).unwrap();
      setStatus({ saved: true });
    } catch (error) {
      setStatus({ error });
    }
  }
  return <section className="mx-auto max-w-2xl px-6 py-16">
    <h1 className="mb-8 text-4xl font-bold">Your profile</h1>
    <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-8 shadow">
      <label className="block">Full name
        <input name="name" autoComplete="name" defaultValue={user.name} maxLength={100} required className="mt-1 w-full rounded-lg border p-3" />
      </label>
      <div><p className="font-medium">Email</p><p className="break-all text-slate-600">{user.email}</p></div>
      <div><p className="font-medium">Account role</p><p className="capitalize text-slate-600">{user.role}</p></div>
      {status.error && <p role="alert" className="text-red-700">{status.error}</p>}
      {status.saved && <p role="status" className="text-green-800">Profile saved.</p>}
      <button type="submit" disabled={status.saving} className="rounded-lg bg-blue-600 px-4 py-3 text-white">
        {status.saving ? "Saving…" : "Save profile"}
      </button>
    </form>
    <Link to="/orders" className="mt-6 inline-block font-semibold text-blue-600">View orders</Link>
  </section>;
}
