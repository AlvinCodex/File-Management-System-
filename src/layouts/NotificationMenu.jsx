import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck, FileText, Folder, ShieldCheck } from "lucide-react";
import { getNotifications, markAllRead, markRead } from "../api/notifications";
import { timeAgo } from "../utils/format";

const ICONS = {
  memo: FileText,
  approval: ShieldCheck,
  file: Folder,
};

const REFRESH_MS = 60000;

export default function NotificationMenu() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [failed, setFailed] = useState(false);
  const menuRef = useRef(null);

  const unreadCount = items.filter((n) => !n.read).length;

  const refresh = useCallback(() => {
    return getNotifications()
      .then((res) => {
        setItems(res.data ?? []);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  // Load on mount, then check again every minute
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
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

  function toggleOpen() {
    if (!open) refresh();
    setOpen((o) => !o);
  }

  function handleItemClick(id) {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    markRead(id).catch(refresh); // if it fails, reload the real state
    setOpen(false);
  }

  function handleMarkAll() {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    markAllRead().catch(refresh);
  }

  return (
    <div className="notif" ref={menuRef}>
      <button
        type="button"
        className="topbar__bell"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={
          unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications, none unread"
        }
        onClick={toggleOpen}
      >
        <Bell size={22} />
        {unreadCount > 0 && <span className="topbar__count">{unreadCount}</span>}
      </button>

      {open && (
        <section className="notif__panel" aria-label="Notifications">
          <header className="notif__header">
            <h2 className="notif__title">Notifications</h2>
            <button
              type="button"
              className="notif__mark-all"
              onClick={handleMarkAll}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={16} aria-hidden="true" />
              Mark all as read
            </button>
          </header>

          {failed && (
            <p className="data-state data-state--error" role="alert" style={{ padding: 16 }}>
              Couldn't load notifications.
            </p>
          )}

          {!failed && items.length === 0 && (
            <p className="data-state" style={{ padding: 16 }}>You're all caught up.</p>
          )}

          <ul className="notif__list">
            {items.map((n) => {
              const Icon = ICONS[n.type] ?? Bell;
              return (
                <li key={n.id}>
                  <Link
                    to={n.link || "/notifications"}
                    className={"notif__item" + (n.read ? "" : " notif__item--unread")}
                    onClick={() => handleItemClick(n.id)}
                  >
                    <span className="notif__icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="notif__body">
                      <span className="notif__item-title">{n.title}</span>
                      <span className="notif__text">{n.text}</span>
                      <span className="notif__time">{timeAgo(n.at)}</span>
                    </span>
                    {!n.read && <span className="notif__dot" aria-label="Unread" />}
                  </Link>
                </li>
              );
            })}
          </ul>

          <footer className="notif__footer">
            <Link to="/notifications" onClick={() => setOpen(false)}>
              View all notifications
            </Link>
          </footer>
        </section>
      )}
    </div>
  );
}