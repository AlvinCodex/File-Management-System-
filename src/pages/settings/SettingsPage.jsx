import { useState } from "react";
import { Bell, Lock, User } from "lucide-react";
import ProfileSection from "./ProfileSection";
import SecuritySection from "./SecuritySection";
import NotificationsSection from "./NotificationsSection";

const TABS = [
  { id: "profile", label: "Profile", icon: User, component: ProfileSection },
  { id: "security", label: "Security", icon: Lock, component: SecuritySection },
  { id: "notifications", label: "Notifications", icon: Bell, component: NotificationsSection },
];

export default function SettingsPage() {
  const [active, setActive] = useState("profile");
  const current = TABS.find((tab) => tab.id === active) ?? TABS[0];
  const Section = current.component;

  return (
    <>
      <h1 className="content__title">Settings</h1>
      <p className="content__subtitle">Manage your account, security and notifications.</p>

      <div className="settings">
        <nav className="settings__tabs" aria-label="Settings sections">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={"settings__tab" + (id === active ? " settings__tab--active" : "")}
              aria-current={id === active ? "true" : undefined}
              onClick={() => setActive(id)}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>

        <section className="settings__panel">
          <Section />
        </section>
      </div>
    </>
  );
}