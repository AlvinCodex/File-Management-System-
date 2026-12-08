import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../utils/format";

export default function ProfilePage() {
  const { user } = useAuth();

  const details = [
    { label: "Full name", value: user.name },
    { label: "Work email", value: user.email },
    { label: "Phone", value: user.phone },
    { label: "Employee ID", value: user.employeeId },
    { label: "Department", value: user.department },
    { label: "Role", value: user.role },
    { label: "Member since", value: user.joinedAt ? formatDate(user.joinedAt) : null },
  ];

  return (
    <>
      <h1 className="content__title">Profile</h1>
      <p className="content__subtitle">Your account details and access.</p>

      <section className="panel profile-header">
        <span className="avatar avatar--large" aria-hidden="true">{user.initials}</span>
        <div>
          <h2 className="profile-header__name">{user.name}</h2>
          <p className="profile-header__role">{user.role}</p>
          <span className="badge badge--blue">{user.department}</span>
        </div>
      </section>

      <section className="panel profile-details">
        <h2 className="panel__title">Personal information</h2>
        <dl className="panel__grid profile-details__grid">
          {details.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value ?? "Not provided"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel profile-access">
        <h2 className="panel__title">Your access</h2>
        <p className="panel__note">
          You can only view files and memos in {user.department}, plus items that have been
          explicitly shared with you. To change your department or role, contact your administrator.
        </p>
      </section>
    </>
  );
}