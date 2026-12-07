import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PasswordInput from "../../components/PasswordInput";
import { useAuth } from "../../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();

    if (!email.trim() || !password) {
      setError("Enter your work email and password.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    setError("");
    login(); // fake login for now; replaced by an API call later
    navigate("/dashboard");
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
            <input type="checkbox" />
            <span>Keep me signed in</span>
          </label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>

        <button type="submit" className="btn btn--primary btn--block">
          Sign in
        </button>
      </form>

      <p className="auth-card__note">
        Use your company account. Access is limited to authorised staff.
      </p>
      <p className="auth-card__help">
        Need help? <a href="#">Contact IT support</a>
      </p>
    </>
  );
}