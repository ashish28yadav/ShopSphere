import { useState, type FormEvent } from "react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { user, loading, login, register, error, clearError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isRegister = mode === "register";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const redirect = new URLSearchParams(location.search).get("redirect") || "/account/orders";

  if (!loading && user) return <Navigate to={redirect} replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearError();
    setSubmitError("");
    setSubmitting(true);
    try {
      if (isRegister) await register(fullName.trim(), email.trim(), password);
      else await login(email.trim(), password);
      navigate(redirect, { replace: true });
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "Sign-in could not be completed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-width auth-page">
      <section className="auth-card">
        <Link className="auth-brand" to="/"><span className="brand-mark"><ShoppingBag size={20} /></span><strong>shop<span>sphere</span></strong></Link>
        <p className="eyebrow">{isRegister ? "JOIN THE GOOD FINDS" : "WELCOME BACK"}</p>
        <h1>{isRegister ? "Create your account" : "Sign in to ShopSphere"}</h1>
        <p className="auth-intro">{isRegister ? "Save your cart, manage delivery addresses, and keep track of your orders." : "Sign in to continue to your ShopSphere account."}</p>
        <form className="auth-form" onSubmit={submit}>
          {isRegister && <label>Full name<input autoComplete="name" required maxLength={120} value={fullName} onChange={(event) => setFullName(event.target.value)} /></label>}
          <label>Email address<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 10 : 1} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} />{isRegister && <small>Use at least 10 characters.</small>}</label>
          {(error || submitError) && <p className="api-error" role="alert">{error || submitError}</p>}
          <button className="checkout-link-button" type="submit" disabled={submitting || loading}>{submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"} <ArrowRight size={16} /></button>
        </form>
        <p className="auth-switch">{isRegister ? "Already have an account?" : "New to ShopSphere?"} <Link to={isRegister ? `/login?redirect=${encodeURIComponent(redirect)}` : `/register?redirect=${encodeURIComponent(redirect)}`}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
        <Link className="auth-continue" to="/products">Continue browsing without signing in</Link>
      </section>
    </main>
  );
}
