import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, ChevronDown, LogOut, Settings, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { USE_DEMO } from "../api/demo";
import NotificationMenu from "./NotificationMenu";

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // Close the menu when clicking outside it or pressing Escape
  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  async function handleSignOut() {
    setOpen(false);
    await logout();
    navigate("/login");
  }

  return (
    <header className="topbar">
      <form className="topbar__search" role="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="search" className="visually-hidden">
          Search
        </label>
        <input type="search" id="search" placeholder="Search files, memos and people" />
      </form>

      <span className="badge badge--outline">{user.department}</span>
      {USE_DEMO && <span className="badge badge--demo">Demo data</span>}

      <NotificationMenu />

      <div className="user-menu" ref={menuRef}>
        <button
          type="button"
          className="topbar__user"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="avatar" aria-hidden="true">{user.initials}</span>
          <span className="topbar__user-text">
            <span className="topbar__user-name">{user.name}</span>
            <span className="topbar__user-role">{user.role}</span>
          </span>
          <ChevronDown
            size={16}
            className={"user-menu__chevron" + (open ? " user-menu__chevron--open" : "")}
            aria-hidden="true"
          />
        </button>

        {open && (
          <div className="user-menu__panel" role="menu">
            <Link
              to="/overview"
              className="user-menu__item user-menu__item--mobile-only"
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <Activity size={18} />
              Overview
            </Link>
            <Link to="/profile" className="user-menu__item" role="menuitem" onClick={() => setOpen(false)}>
              <User size={18} />
              Profile
            </Link>
            <Link to="/settings" className="user-menu__item" role="menuitem" onClick={() => setOpen(false)}>
              <Settings size={18} />
              Settings
            </Link>
            <hr className="user-menu__divider" />
            <button type="button" className="user-menu__item" role="menuitem" onClick={handleSignOut}>
              <LogOut size={18} />
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}