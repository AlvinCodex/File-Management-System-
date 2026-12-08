import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Clock,
  FileText,
  Folder,
  MoreHorizontal,
  Plus,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import useFetch from "../../hooks/useFetch";
import { formatDate, formatDateTime, timeAgo } from "../../utils/format";
import { getActivity, getRecentFiles, getRecentMemos, getSummary } from "../../api/overview";
import DataState from "../../components/DataState";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import FileTypeTile from "../../components/FileTypeTile";

// The API sends data only. Icons and links are decided here.
const STAT_META = {
  approvals: { icon: ShieldCheck, to: "/approvals" },
  memos: { icon: FileText, to: "/memos" },
  files: { icon: Folder, to: "/files" },
  acks: { icon: Check, to: "/memos" },
};

const ACTIVITY_ICONS = {
  upload: Upload,
  approve: Check,
  version: Clock,
  memo: FileText,
};

const rows = (section) => section.data?.data ?? [];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function OverviewPage() {
  const { user } = useAuth();
  const summary = useFetch(getSummary);
  const files = useFetch(getRecentFiles);
  const memos = useFetch(getRecentMemos);
  const activity = useFetch(getActivity);

  const firstName = user.name.split(" ")[0];
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <>
      <header className="dash-header">
        <div>
          <h1 className="dash-header__title">
            {getGreeting()}, {firstName}
          </h1>
          <p className="dash-header__subtitle">
            Here's what's happening in your {user.department} workspace.
          </p>
        </div>

        <div className="dash-header__actions">
          <Link to="/memos" className="btn btn--outline btn--icon">
            <Plus size={18} aria-hidden="true" />
            New memo
          </Link>
          <Link to="/files" className="btn btn--primary btn--icon">
            <Upload size={18} aria-hidden="true" />
            Upload file
          </Link>
        </div>
      </header>

      <p className="dash-date">{today}</p>

      <DataState
        loading={summary.loading}
        error={summary.error}
        onRetry={summary.reload}
        isEmpty={rows(summary).length === 0}
        emptyText="No summary available yet."
      >
        <section className="stat-grid" aria-label="Summary">
          {rows(summary).map((stat) => {
            const meta = STAT_META[stat.id] ?? { icon: FileText, to: "/overview" };
            return <StatCard key={stat.id} {...stat} icon={meta.icon} to={meta.to} />;
          })}
        </section>
      </DataState>

      <div className="dash-grid">
        <div className="dash-col">
          <section className="dash-card" aria-labelledby="recent-files-title">
            <div className="dash-card__header">
              <h2 id="recent-files-title" className="dash-card__title">Recent files</h2>
              <Link to="/files" className="dash-card__link">
                View all files <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <DataState
              loading={files.loading}
              error={files.error}
              onRetry={files.reload}
              isEmpty={rows(files).length === 0}
              emptyText="No files yet."
            >
              <ul className="item-list">
                {rows(files).map((file) => (
                  <li key={file.id} className="item-row">
                    <FileTypeTile type={file.type} />
                    <div className="item-row__main">
                      <Link to="/files" className="item-row__title">{file.name}</Link>
                      <p className="item-row__meta">
                        {file.owner} · {formatDate(file.updatedAt)}
                      </p>
                    </div>
                    <StatusBadge status={file.status} />
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`More actions for ${file.name}`}
                    >
                      <MoreHorizontal size={20} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </DataState>
          </section>

          <section className="dash-card" aria-labelledby="recent-memos-title">
            <div className="dash-card__header">
              <h2 id="recent-memos-title" className="dash-card__title">Recent memos</h2>
              <Link to="/memos" className="dash-card__link">
                View all memos <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <DataState
              loading={memos.loading}
              error={memos.error}
              onRetry={memos.reload}
              isEmpty={rows(memos).length === 0}
              emptyText="No memos yet."
            >
              <ul className="item-list">
                {rows(memos).map((memo) => (
                  <li key={memo.id} className="item-row">
                    <FileText size={24} className="item-row__icon" aria-hidden="true" />
                    <div className="item-row__main">
                      <Link to="/memos" className="item-row__title">{memo.title}</Link>
                      <p className="item-row__meta">
                        From {memo.from} · {formatDateTime(memo.sentAt)}
                      </p>
                    </div>
                    <StatusBadge status={memo.status} />
                  </li>
                ))}
              </ul>
            </DataState>
          </section>
        </div>

        <div className="dash-col">
          <section className="dash-card" aria-labelledby="next-move-title">
            <h2 id="next-move-title" className="dash-card__title">Make your next move</h2>
            <div className="quick-actions">
              <Link to="/files" className="btn btn--primary btn--block btn--icon btn--lg">
                <Upload size={20} aria-hidden="true" />
                Upload a file
              </Link>
              <Link to="/memos" className="btn btn--outline btn--block btn--icon btn--lg">
                <Plus size={20} aria-hidden="true" />
                Create a memo
              </Link>
            </div>
          </section>

          <section className="dash-card" aria-labelledby="activity-title">
            <h2 id="activity-title" className="dash-card__title">Latest activity</h2>

            <DataState
              loading={activity.loading}
              error={activity.error}
              onRetry={activity.reload}
              isEmpty={rows(activity).length === 0}
              emptyText="No recent activity."
            >
              <ol className="activity">
                {rows(activity).map((item) => {
                  const Icon = ACTIVITY_ICONS[item.type] ?? FileText;
                  return (
                    <li key={item.id} className="activity__item">
                      <Icon size={20} className="activity__icon" aria-hidden="true" />
                      <div>
                        <p className="activity__who">{item.who}</p>
                        <p className="activity__what">{item.what}</p>
                        <p className="activity__time">{timeAgo(item.at)}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </DataState>
          </section>
        </div>
      </div>
    </>
  );
}