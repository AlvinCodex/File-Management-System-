import { useState } from "react";
import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { forgotPassword } from "../../api/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid work email address.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Lock className="auth-card__icon" size={28} aria-hidden="true" />
      <h1 className="auth-card__title">Forgot your password?</h1>
      <p className="auth-card__subtitle">
        Enter your work email and we'll send you a secure link to reset your password.
      </p>

      {sent ? (
        <p className="form__success" role="status">
          If {email} is registered, a reset link is on its way. It expires in 30 minutes.
        </p>
      ) : (
        <form className="form" onSubmit={handleSubmit} noValidate>
          {error && (
            <p className="form__error" role="alert">
              {error}
            </p>
          )}

          <div className="form__group">
            <label htmlFor="reset-email">Work email</label>
            <input
              type="email"
              id="reset-email"
              placeholder="name@babcockgroup.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}

      <Link className="auth-card__back" to="/login">
        Back to sign in
      </Link>

      <p className="auth-card__note">For your security, reset links expire after 30 minutes.</p>
      <p className="auth-card__help">
        Need help? <a href="#">Contact IT support</a>
      </p>
    </>
  );
}