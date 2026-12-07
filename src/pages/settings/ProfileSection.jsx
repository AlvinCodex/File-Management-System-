import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

export default function ProfileSection() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    setSaved(false);

    if (!name.trim()) {
      setError("Your name can't be empty.");
      return;
    }

    setError("");
    updateUser({ name: name.trim(), phone: phone.trim() }); // later: PATCH /users/me
    setSaved(true);
  }

  return (
    <>
      <h2 className="settings__title">Profile</h2>
      <p className="settings__intro">
        Update how your name and phone number appear to colleagues.
      </p>

      <form className="form" onSubmit={handleSubmit} noValidate>
        {error && <p className="form__error" role="alert">{error}</p>}
        {saved && <p className="form__success" role="status">Your profile has been updated.</p>}

        <div className="settings__fields">
          <div className="form__group">
            <label htmlFor="full-name">Full name</label>
            <input
              type="text"
              id="full-name"
              value={name}
              onChange={(e) => { setName(e.target.value); setSaved(false); }}
              autoComplete="name"
            />
          </div>

          <div className="form__group">
            <label htmlFor="phone">Phone</label>
            <input
              type="text"
              inputMode="tel"
              id="phone"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setSaved(false); }}
              autoComplete="tel"
            />
          </div>

          <div className="form__group">
            <label htmlFor="email">Work email</label>
            <input type="email" id="email" value={user.email ?? ""} readOnly />
          </div>

          <div className="form__group">
            <label htmlFor="employee-id">Employee ID</label>
            <input type="text" id="employee-id" value={user.employeeId ?? ""} readOnly />
          </div>

          <div className="form__group">
            <label htmlFor="department">Department</label>
            <input type="text" id="department" value={user.department} readOnly />
          </div>

          <div className="form__group">
            <label htmlFor="role">Role</label>
            <input type="text" id="role" value={user.role} readOnly />
          </div>
        </div>

        <p className="settings__hint">
          Email, department and role are set by your administrator. Contact IT support if
          any of them need to change.
        </p>

        <div>
          <button type="submit" className="btn btn--primary">Save changes</button>
        </div>
      </form>
    </>
  );
}