const TONES = {
  Draft: "draft",
  Submitted: "submitted",
  "In Review": "review",
  Approved: "approved",
  Rejected: "rejected",
  Announced: "announced",
  Archived: "archived",
};

export default function StatusBadge({ status }) {
  const tone = TONES[status] ?? "draft";
  return <span className={`status-badge status-badge--${tone}`}>{status}</span>;
}