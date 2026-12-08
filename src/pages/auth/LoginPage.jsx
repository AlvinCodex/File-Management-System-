import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import PasswordInput from "../../components/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { USE_DEMO, resetDemo } from "../../api/demo";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already signed in: skip the login page
  if (user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(e) {
    e.preventDefault();

    if (!email.trim() || !password) {
      setError("Enter your work email and password.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password, remember);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message); // e.g. "Invalid email or password"
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1 className="auth-card__title">Welcome back</h1>
      <p className="auth-card__subtitle">Sign in to your staff workspace.</p>

      <form className="form" onSubmit={handleSubmit} noValidate>
        {error && (
          <p className="form__error" role="alert">
            {error}
          </p>
        )}

        <div className="form__group">
          <label htmlFor="email">Work email</label>
          <input
            type="email"
            id="email"
            placeholder="name@babcockgroup.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="form__group">
          <label htmlFor="password">Password</label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="form__row">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Keep me signed in</span>
          </label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="auth-card__note">
        Use your company account. Access is limited to authorised staff.
      </p>
      <p className="auth-card__help">
        Need help? <a href="#">Contact IT support</a>
      </p>

      {USE_DEMO && (
        <p className="demo-hint">
          Demo mode: any email and password signs you in. Use the password <strong>wrong</strong>{" "}
          to see the error state.{" "}
          <button type="button" className="link-btn" onClick={resetDemo}>
            Reset demo data
          </button>
        </p>
      )}
    </>
  );
}