import { useState } from "react";
import PasswordInput from "../../components/PasswordInput";

export default function SecuritySection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    setDone(false);

    if (!current || !next || !confirm) {
      setError("Fill in all three password fields.");
      return;
    }
    if (next.length < 8) {
      setError("Your new password must be at least 8 characters.");
      return;
    }
    if (next === current) {
      setError("Your new password must be different from the current one.");
      return;
    }
    if (next !== confirm) {
      setError("The new password and the confirmation don't match.");
      return;
    }

    setError("");
    // later: POST /users/me/change-password with { currentPassword, newPassword }
    setCurrent("");
    setNext("");
    setConfirm("");
    setDone(true);
  }

  return (
    <>
      <h2 className="settings__title">Security</h2>
      <p className="settings__intro">Choose a strong password that you don't use anywhere else.</p>

      <form className="form settings__narrow" onSubmit={handleSubmit} noValidate>
        {error && <p className="form__error" role="alert">{error}</p>}
        {done && <p className="form__success" role="status">Your password has been updated.</p>}

        <div className="form__group">
          <label htmlFor="current-password">Current password</label>
          <PasswordInput
            id="current-password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>

        <div className="form__group">
          <label htmlFor="new-password">New password</label>
          <PasswordInput
            id="new-password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </div>

        <div className="form__group">
          <label htmlFor="confirm-password">Confirm new password</label>
          <PasswordInput
            id="confirm-password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>

        <p className="settings__hint">Use at least 8 characters.</p>

        <div>
          <button type="submit" className="btn btn--primary">Update password</button>
        </div>
      </form>
    </>
  );
}