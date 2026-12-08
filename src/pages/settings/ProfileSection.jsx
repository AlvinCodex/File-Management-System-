import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import useFetch from "../../hooks/useFetch";
import { getDepartments, getRoles } from "../../api/lookups";

export default function ProfileSection() {
  const { user, updateProfile } = useAuth();
  const departments = useFetch(getDepartments);
  const roles = useFetch(getRoles);

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [departmentId, setDepartmentId] = useState(String(user.departmentId));
  const [roleId, setRoleId] = useState(String(user.roleId));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // If a list hasn't loaded, fall back to the user's current value
  const departmentOptions = departments.data?.data?.length
    ? departments.data.data
    : [{ id: user.departmentId, name: user.department }];
  const roleOptions = roles.data?.data?.length
    ? roles.data.data
    : [{ id: user.roleId, name: user.role }];

  const departmentChanged = departmentId !== String(user.departmentId);
  const newDepartmentName =
    departmentOptions.find((d) => String(d.id) === departmentId)?.name ?? "";

  function handleChange(setter) {
    return (e) => {
      setter(e.target.value);
      setSaved(false);
      setConfirming(false);
    };
  }

  async function applyChanges() {
    setSaving(true);
    setError("");
    try {
      await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        departmentId,
        roleId,
      });
      setConfirming(false);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    setSaved(false);

    if (!name.trim()) {
      setError("Your name can't be empty.");
      return;
    }

    setError("");

    // Moving department changes what you can see, so ask first
    if (departmentChanged) {
      setConfirming(true);
      return;
    }

    applyChanges();
  }

  function cancelDepartmentChange() {
    setDepartmentId(String(user.departmentId));
    setConfirming(false);
  }

  return (
    <>
      <h2 className="settings__title">Profile</h2>
      <p className="settings__intro">Update your personal details, department and role.</p>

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
              onChange={handleChange(setName)}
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
              onChange={handleChange(setPhone)}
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
            <select id="department" value={departmentId} onChange={handleChange(setDepartmentId)}>
              {departmentOptions.map((d) => (
                <option key={d.id} value={String(d.id)}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="form__group">
            <label htmlFor="role">Role</label>
            <select id="role" value={roleId} onChange={handleChange(setRoleId)}>
              {roleOptions.map((r) => (
                <option key={r.id} value={String(r.id)}>{r.name}</option>
              ))}
            </select>
          </div>
        </div>

        <p className="settings__hint">
          Your department decides which files and memos you can see. Your work email and
          employee ID are set by IT and can't be changed here.
        </p>

        {confirming && (
          <div className="settings__warning" role="alertdialog" aria-labelledby="move-title">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <p id="move-title" className="settings__warning-title">
                Move from {user.department} to {newDepartmentName}?
              </p>
              <p>
                You will stop seeing {user.department} files and memos, and see{" "}
                {newDepartmentName} content instead.
              </p>
              <div className="settings__warning-actions">
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={applyChanges}
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Yes, change department"}
                </button>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={cancelDepartmentChange}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <div>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving && !confirming ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </>
  );
}