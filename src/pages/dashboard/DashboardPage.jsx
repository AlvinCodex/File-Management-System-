import { Link } from "react-router-dom";
import { Activity, Folder, FileText, ShieldCheck } from "lucide-react";
import logo from "../../assets/logo.png";
import { useAuth } from "../../context/AuthContext";

const cards = [
  {
    title: "Department files",
    text: "Find, organise and securely share your team's documents.",
    action: "Explore files",
    to: "/files",
    icon: Folder,
  },
  {
    title: "Internal memos",
    text: "Stay informed with announcements and team updates.",
    action: "Read memos",
    to: "/memos",
    icon: FileText,
  },
  {
    title: "Your approvals",
    text: "Review requests and keep important work moving.",
    action: "View approvals",
    to: "/approvals",
    icon: ShieldCheck,
  },
];

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <>
      <h1 className="content__title">Your {user.department} workspace</h1>
      <p className="content__subtitle">The right information, in the right hands.</p>

      <Link to="/overview" className="btn btn--outline btn--icon overview-link">
        <Activity size={18} aria-hidden="true" />
        See your overview
      </Link>

      <section className="banner">
        <div className="banner__text">
          <p className="banner__eyebrow">Connected work. Confident decisions.</p>
          <h2 className="banner__title">
            Everything your team needs.<br />Together in one workspace.
          </h2>
          <p className="banner__sub">
            Files, internal memos and approvals — built around {user.department}.
          </p>
        </div>
        <img src={logo} alt="" className="banner__logo" />
      </section>

      <section className="cards" aria-label="Quick access">
        {cards.map(({ title, text, action, to, icon: Icon }) => (
          <article className="card" key={title}>
            <Icon className="card__icon" size={28} aria-hidden="true" />
            <h3 className="card__title">{title}</h3>
            <p className="card__text">{text}</p>
            <Link to={to} className="btn btn--outline">
              {action}
            </Link>
          </article>
        ))}
      </section>

      <section className="panel">
        <h2 className="panel__title">A workspace built around your team</h2>
        <dl className="panel__grid">
          <div><dt>Department</dt><dd>{user.department}</dd></div>
          <div><dt>Your role</dt><dd>{user.role}</dd></div>
          <div><dt>Access</dt><dd>Department-scoped</dd></div>
          <div><dt>Security</dt><dd>Internal use only</dd></div>
        </dl>
        <p className="panel__note">
          You can only view files in {user.department} and items explicitly shared with you.
        </p>
      </section>
    </>
  );
}