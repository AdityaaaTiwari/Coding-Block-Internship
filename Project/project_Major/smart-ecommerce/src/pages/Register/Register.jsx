import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { register } from "../../services/authService";
import { errorMessage } from "../../services/api";

export default function Register() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const { name, email, password, confirmPassword } = Object.fromEntries(new FormData(event.currentTarget));
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setError("");
    setPending(true);
    try {
      await register({ name, email, password });
      navigate("/login", { replace: true, state: { from: state?.from, registered: true } });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return <section className="mx-auto max-w-md px-6 py-20">
    <div className="rounded-[24px] bg-white p-8 shadow-lg">
      <h1 className="mb-6 text-center text-3xl font-bold">Create Account</h1>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">Full name<input name="name" autoComplete="name" maxLength={100} required className="w-full rounded-lg border p-3" /></label>
        <label className="block">Email<input type="email" name="email" autoComplete="email" maxLength={254} required className="w-full rounded-lg border p-3" /></label>
        <label className="block">Password<input type="password" name="password" autoComplete="new-password" minLength={10} required className="w-full rounded-lg border p-3" /></label>
        <p className="text-sm text-slate-600">Use at least 10 characters.</p>
        <label className="block">Confirm password<input type="password" name="confirmPassword" autoComplete="new-password" minLength={10} required className="w-full rounded-lg border p-3" /></label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button type="submit" disabled={pending} className="w-full rounded-lg bg-blue-600 py-3 text-white hover:bg-blue-700 disabled:opacity-50">
          {pending ? "Creating account…" : "Register"}
        </button>
      </form>
      <p className="mt-6 text-center">Already have an account? <Link to="/login" state={{ from: state?.from }} className="font-semibold text-blue-600">Login</Link></p>
    </div>
  </section>;
}
