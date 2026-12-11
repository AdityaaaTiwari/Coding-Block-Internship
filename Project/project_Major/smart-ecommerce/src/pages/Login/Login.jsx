import { useState } from "react";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { signedIn } from "../../redux/features/auth/authSlice";
import { login } from "../../services/authService";
import { errorMessage } from "../../services/api";

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setPending(true);
    try {
      const user = await login(fields);
      dispatch(signedIn(user));
      navigate(state?.from || (user.role === "customer" ? "/" : `/${user.role}`), { replace: true });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return <section className="mx-auto max-w-md px-6 py-20">
    <div className="rounded-2xl bg-white p-8 shadow-lg">
      <h1 className="mb-6 text-center text-3xl font-bold">Login</h1>
      {state?.registered && <p role="status" className="mb-4 text-green-800">Account created. Sign in to continue.</p>}
      <form onSubmit={submit} className="space-y-5">
        <label className="block">Email<input type="email" name="email" autoComplete="email" maxLength={254} required className="w-full rounded-lg border p-3" /></label>
        <label className="block">Password<input type="password" name="password" autoComplete="current-password" required className="w-full rounded-lg border p-3" /></label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button type="submit" disabled={pending} className="w-full rounded-lg bg-blue-600 py-3 text-white hover:bg-blue-700 disabled:opacity-50">
          {pending ? "Signing in…" : "Login"}
        </button>
      </form>
      <p className="mt-6 text-center">Don’t have an account? <Link to="/register" state={{ from: state?.from }} className="font-semibold text-blue-600">Register</Link></p>
    </div>
  </section>;
}
