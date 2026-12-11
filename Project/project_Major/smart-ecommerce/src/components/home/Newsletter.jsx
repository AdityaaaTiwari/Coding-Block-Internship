import { useState } from "react";
import api, { errorMessage } from "../../services/api";

export default function Newsletter() {
  const [status, setStatus] = useState({});
  async function subscribe(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = new FormData(form).get("email");
    setStatus({ pending: true });
    try {
      await api.post("/newsletter", { email });
      form.reset();
      setStatus({ saved: true });
    } catch (error) {
      setStatus({ error: errorMessage(error) });
    }
  }

  return <section className="bg-slate-100 px-6 py-20">
    <div className="mx-auto max-w-5xl rounded-[20px] bg-white px-8 py-12 text-center shadow-sm">
      <h2 className="text-3xl font-bold text-slate-900">Marketplace updates</h2>
      <p className="mx-auto mt-3 max-w-2xl text-gray-500">Join the mailing list for offers and product launches.</p>
      <form onSubmit={subscribe} className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <input aria-label="Email address" type="email" name="email" maxLength={254} required placeholder="Enter your email"
          className="w-full max-w-md rounded-[10px] border border-slate-300 px-4 py-3" />
        <button type="submit" disabled={status.pending} className="rounded-[10px] bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50">
          {status.pending ? "Saving…" : "Subscribe"}
        </button>
      </form>
      {status.saved && <p role="status" className="mt-4 text-green-800">Your email is on the mailing list.</p>}
      {status.error && <p role="alert" className="mt-4 text-red-700">{status.error}</p>}
    </div>
  </section>;
}
