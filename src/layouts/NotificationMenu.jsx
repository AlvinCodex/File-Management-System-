import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck, FileText, Folder, ShieldCheck } from "lucide-react";

const ICONS = {
  memo: FileText,
  approval: ShieldCheck,
  file: Folder,
};

// Demo data for now. Later this comes from the backend.
const INITIAL_NOTIFICATIONS = [
  {
    id: 1,
    type: "approval",
    title: "Approval requested",
    text: "The Q4 Budget Review Meeting memo is waiting for your approval.",
    time: "10 min ago",
    read: false,
    to: "/approvals",
  },
  {
    id: 2,
    type: "memo",
    title: "New memo from HR",
    text: "Updated Expense Policy has been sent to Finance.",
    time: "1 hour ago",
    read: false,
    to: "/memos",
  },
  {
    id: 3,
    type: "file",
    title: "File shared with you",
    text: "Operations shared Year-End Closing Schedule.xlsx with Finance.",
    time: "3 hours ago",
    read: false,
    to: "/files",
  },
  {
    id: 4,
    type: "memo",
    title: "Acknowledgment needed",
    text: "Please confirm you have read the Year-End Closing Schedule memo.",
    time: "Yesterday",
    read: false,
    to: "/memos",
  },
  {
    id: 5,
    type: "approval",
    title: "Memo approved",
    text: "Your Vendor Payment Policy memo was approved.",
    time: "2 days ago",
    read: true,
    to: "/memos",
  },
];

export default function NotificationMenu() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(INITIAL_NOTIFICATIONS);
  const menuRef = useRef(null);

  const unreadCount = items.filter((n) => !n.read).length;

  // Close when clicking outside or pressing Escape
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

  function markAsRead(id) {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setOpen(false);
  }

  function markAllAsRead() {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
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
        onClick={() => setOpen((o) => !o)}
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
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={16} aria-hidden="true" />
              Mark all as read
            </button>
          </header>

          <ul className="notif__list">
            {items.map((n) => {
              const Icon = ICONS[n.type] ?? Bell;
              return (
                <li key={n.id}>
                  <Link
                    to={n.to}
                    className={"notif__item" + (n.read ? "" : " notif__item--unread")}
                    onClick={() => markAsRead(n.id)}
                  >
                    <span className="notif__icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="notif__body">
                      <span className="notif__item-title">{n.title}</span>
                      <span className="notif__text">{n.text}</span>
                      <span className="notif__time">{n.time}</span>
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