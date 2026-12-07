import { Outlet } from "react-router-dom";
import logo from "../assets/logo.png";

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <aside className="auth-brand">
        <img className="auth-brand__logo" src={logo} alt="Babcock Investment Group logo" />
        <h2 className="auth-brand__company">Babcock Investment Group</h2>
        <span className="badge badge--blue">Staff workspace</span>

        <h1 className="auth-brand__headline">
          One place.<br />Every file.<br />A connected team.
        </h1>
        <p className="auth-brand__text">
          Manage your department's files, stay informed with internal memos, and keep approvals moving.
        </p>

        <ul className="auth-brand__list">
          <li>Secure, department-based access</li>
          <li>Clear approvals and version history</li>
          <li>Important updates, never missed</li>
        </ul>

        <p className="auth-brand__copyright">&copy; 2026 Babcock Investment Group</p>
      </aside>

      <main className="auth-form-panel">
        <div className="auth-card">
          <Outlet />
        </div>
      </main>
    </div>
  );
}