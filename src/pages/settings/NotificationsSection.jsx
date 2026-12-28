import { useState } from "react";
import { CheckCheck, FileText, Folder, ShieldCheck } from "lucide-react";
import Switch from "../../components/Switch";
import DataState from "../../components/DataState";
import useFetch from "../../hooks/useFetch";
import { getNotificationSettings, saveNotificationSettings } from "../../api/users";

const OPTIONS = [
  { id: "memos", label: "New memos", description: "When a memo is sent to you or your department.", icon: FileText },
  { id: "approvals", label: "Approval requests", description: "When something is waiting for your approval.", icon: ShieldCheck },
  { id: "acknowledgments", label: "Acknowledgment reminders", description: "When a memo needs you to confirm you've read it.", icon: CheckCheck },
  { id: "files", label: "Files shared with you", description: "When another department shares a file with yours.", icon: Folder },
];

export default function NotificationsSection() {
  const settings = useFetch(getNotificationSettings);
  const [saveError, setSaveError] = useState("");

  const prefs = settings.data ?? {};

  // Update the screen first, then save. If saving fails, reload the real values.
  function save(next) {
    setSaveError("");
    settings.setData(next);
    saveNotificationSettings(next).catch((err) => {
      setSaveError(err.message);
      settings.reload();
    });
  }

  function toggle(id, channel, value) {
    save({ ...prefs, [id]: { ...prefs[id], [channel]: value } });
  }

  function setAll(value) {
    save(Object.fromEntries(OPTIONS.map((o) => [o.id, { inApp: value, email: value }])));
  }

  return (
    <>
      <h2 className="settings__title">Notifications</h2>
      <p className="settings__intro">
        Choose how you want to hear about activity. Changes save automatically.
      </p>

      {saveError && <p className="form__error" role="alert">{saveError}</p>}

      <DataState
        loading={settings.loading}
        error={settings.error}
        onRetry={settings.reload}
      >
        <div className="notif-tools">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => setAll(true)}>
            Turn everything on
          </button>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => setAll(false)}>
            Mute everything
          </button>
        </div>

        <div className="notif-prefs" role="group" aria-label="Notification preferences">
          <div className="notif-prefs__head" aria-hidden="true">
            <span />
            <span>In-app</span>
            <span>Email</span>
          </div>

          {OPTIONS.map(({ id, label, description, icon: Icon }) => (
            <div className="notif-prefs__row" key={id}>
              <div className="notif-prefs__item">
                <span className="notif-prefs__icon" aria-hidden="true"><Icon size={20} /></span>
                <div>
                  <p className="notif-prefs__label">{label}</p>
                  <p className="notif-prefs__desc">{description}</p>
                </div>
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
      </DataState>
    </>
  );
}