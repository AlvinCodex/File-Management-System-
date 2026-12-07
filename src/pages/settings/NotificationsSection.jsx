import Switch from "../../components/Switch";
import useStoredState from "./useStoredState";

const OPTIONS = [
  { id: "memos", label: "New memos", description: "When a memo is sent to you or your department." },
  { id: "approvals", label: "Approval requests", description: "When something is waiting for your approval." },
  { id: "acknowledgments", label: "Acknowledgment reminders", description: "When a memo needs you to confirm you've read it." },
  { id: "files", label: "Files shared with you", description: "When another department shares a file with yours." },
];

const DEFAULTS = Object.fromEntries(
  OPTIONS.map((option) => [option.id, { inApp: true, email: option.id !== "files" }])
);

export default function NotificationsSection() {
  const [prefs, setPrefs] = useStoredState("fms_notification_prefs", DEFAULTS);

  function toggle(id, channel, value) {
    setPrefs((current) => ({
      ...current,
      [id]: { ...current[id], [channel]: value },
    }));
  }

  return (
    <>
      <h2 className="settings__title">Notifications</h2>
      <p className="settings__intro">
        Choose how you want to hear about activity. Changes save automatically.
      </p>

      <div className="notif-prefs" role="group" aria-label="Notification preferences">
        <div className="notif-prefs__head" aria-hidden="true">
          <span>In-app</span>
          <span>Email</span>
        </div>

        {OPTIONS.map(({ id, label, description }) => (
          <div className="notif-prefs__row" key={id}>
            <div className="notif-prefs__text">
              <p className="notif-prefs__label">{label}</p>
              <p className="notif-prefs__desc">{description}</p>
            </div>
            <div className="notif-prefs__switch">
              <span className="notif-prefs__channel">In-app</span>
              <Switch
                checked={prefs[id]?.inApp ?? true}
                onChange={(value) => toggle(id, "inApp", value)}
                label={`${label}: in-app`}
              />
            </div>
            <div className="notif-prefs__switch">
              <span className="notif-prefs__channel">Email</span>
              <Switch
                checked={prefs[id]?.email ?? false}
                onChange={(value) => toggle(id, "email", value)}
                label={`${label}: email`}
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}