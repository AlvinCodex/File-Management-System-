import { Link } from "react-router-dom";

export default function StatCard({ label, value, note, tone, icon: Icon, to }) {
  return (
    <Link to={to} className="stat-card">
      <span className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        <Icon
          size={22}
          className={`stat-card__icon stat-card__icon--${tone}`}
          aria-hidden="true"
        />
      </span>
      <span className="stat-card__value">{String(value).padStart(2, "0")}</span>
      <span className={`stat-card__note stat-card__note--${tone}`}>{note}</span>
    </Link>
  );
}