import { NavLink, useNavigate } from "react-router-dom";
import { Activity, LayoutDashboard, Folder, FileText, ShieldCheck, Bell, User, LogOut } from "lucide-react";
import logo from "../assets/logo.png";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  // desktopOnly: hidden from the mobile bottom bar (reached from the dashboard and profile menu)
  { to: "/overview", label: "Overview", icon: Activity, desktopOnly: true },
  { to: "/files", label: "Files", icon: Folder },
  { to: "/memos", label: "Memos", icon: FileText },
  { to: "/approvals", label: "Approvals", icon: ShieldCheck },
  { to: "/notifications", label: "Notifications", icon: Bell, desktopOnly: true },
  { to: "/admin", label: "Admin", icon: User },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logout();
    navigate("/login");
  }

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <img src={logo} alt="" className="sidebar__logo" />
        <span className="sidebar__name">
          Babcock<br />Investment Group
        </span>
      </div>

      <nav className="sidebar__nav" aria-label="Main navigation">
        <p className="sidebar__label">Workspace</p>
        <ul>
          {links.map(({ to, label, icon: Icon, desktopOnly }) => (
            <li key={to} className={desktopOnly ? "sidebar__item--desktop-only" : undefined}>
              <NavLink
                to={to}
                title={label}
                className={({ isActive }) =>
                  "sidebar__link" + (isActive ? " sidebar__link--active" : "")
                }
              >
                <Icon size={22} aria-hidden="true" />
                <span className="sidebar__text">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar__footer">
        <p className="sidebar__tagline">
          Your work.<br />One secure place.
        </p>
        <p className="sidebar__meta">
          Internal workspace<br />{user.department} department
        </p>
        <button type="button" className="sidebar__link" onClick={handleSignOut}>
          <LogOut size={20} aria-hidden="true" />
          <span className="sidebar__text">Sign out</span>
        </button>
      </div>
    </aside>
  );
}