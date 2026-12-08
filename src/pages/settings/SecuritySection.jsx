import { useState } from "react";
import { KeyRound, Laptop, ShieldCheck, Smartphone } from "lucide-react";
import Switch from "../../components/Switch";
import DataState from "../../components/DataState";
import useFetch from "../../hooks/useFetch";
import * as usersApi from "../../api/users";
import { formatDateTime, timeAgo } from "../../utils/format";

const IT_SUPPORT_EMAIL = import.meta.env.VITE_IT_SUPPORT_EMAIL ?? "it-support@babcockgroup.com";

export default function SecuritySection() {
  const twoFactor = useFetch(usersApi.getTwoFactor);
  const sessions = useFetch(usersApi.getSessions);
  const signIns = useFetch(usersApi.getSignIns);
  const [actionError, setActionError] = useState("");

  const sessionList = sessions.data?.data ?? [];
  const signInList = signIns.data?.data ?? [];
  const hasOthers = sessionList.some((s) => !s.current);

  async function run(action, onDone) {
    setActionError("");
    try {
      await action();
      onDone();
    } catch (err) {
      setActionError(err.message);
    }
  }

  const toggleTwoFactor = (enabled) =>
    run(() => usersApi.setTwoFactor(enabled), () => twoFactor.setData({ enabled }));

  const endSession = (id) => run(() => usersApi.endSession(id), sessions.reload);

  const endOthers = () => run(usersApi.endOtherSessions, sessions.reload);

  return (
    <>
      <h2 className="settings__title">Security</h2>
      <p className="settings__intro">Protect your account and keep an eye on where it is used.</p>

      {actionError && <p className="form__error" role="alert">{actionError}</p>}

      <div className="settings-card">
        <div className="settings-card__head">
          <span className="settings-card__icon" aria-hidden="true"><KeyRound size={20} /></span>
          <div className="settings-card__body">
            <h3 className="settings-card__title">Password</h3>
            <p className="settings-card__text">
              Passwords are managed by IT. To change or reset yours, contact IT support.
            </p>
            <a
              className="btn btn--outline btn--sm settings-card__action"
              href={`mailto:${IT_SUPPORT_EMAIL}?subject=Password%20reset%20request`}
            >
              Contact IT support
            </a>
          </div>
        </div>
      </div>

      <div className="settings-card">
        <div className="settings-card__head">
          <span className="settings-card__icon" aria-hidden="true"><ShieldCheck size={20} /></span>
          <div className="settings-card__body">
            <h3 className="settings-card__title">Two-factor authentication</h3>
            <p className="settings-card__text">
              Ask for a verification code when you sign in on a new device.
            </p>
          </div>
          <div className="settings-card__control">
            {twoFactor.loading ? (
              <span className="settings__hint">Loading…</span>
            ) : twoFactor.error ? (
              <button type="button" className="link-btn" onClick={twoFactor.reload}>Retry</button>
            ) : (
              <Switch
                checked={twoFactor.data?.enabled ?? false}
                onChange={toggleTwoFactor}
                label="Two-factor authentication"
              />
            )}
          </div>
        </div>
      </div>

      <div className="settings-card">
        <div className="settings-card__head">
          <div className="settings-card__body">
            <h3 className="settings-card__title">Where you're signed in</h3>
            <p className="settings-card__text">Sign out of any device you don't recognise.</p>
          </div>
          {hasOthers && (
            <button type="button" className="link-btn" onClick={endOthers}>
              Sign out of all other devices
            </button>
          )}
        </div>

        <DataState
          loading={sessions.loading}
          error={sessions.error}
          onRetry={sessions.reload}
          isEmpty={sessionList.length === 0}
          emptyText="No active sessions."
        >
          <ul className="session-list">
            {sessionList.map((s) => {
              const Icon = s.type === "phone" ? Smartphone : Laptop;
              return (
                <li className="session" key={s.id}>
                  <span className="session__icon" aria-hidden="true"><Icon size={20} /></span>
                  <div className="session__main">
                    <p className="session__device">{s.device}</p>
                    <p className="session__meta">
                      {s.place} · {s.current ? "Active now" : timeAgo(s.lastActive)}
                    </p>
                  </div>
                  {s.current ? (
                    <span className="chip chip--info">This device</span>
                  ) : (
                    <button type="button" className="link-btn" onClick={() => endSession(s.id)}>
                      Sign out
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </DataState>
      </div>

      <div className="settings-card">
        <h3 className="settings-card__title">Recent sign-ins</h3>

        <DataState
          loading={signIns.loading}
          error={signIns.error}
          onRetry={signIns.reload}
          isEmpty={signInList.length === 0}
          emptyText="No sign-ins recorded yet."
        >
          <ul className="session-list">
            {signInList.map((s) => (
              <li className="session" key={s.id}>
                <div className="session__main">
                  <p className="session__device">{s.device}</p>
                  <p className="session__meta">{formatDateTime(s.at)}</p>
                </div>
                <span className={"chip " + (s.success ? "chip--ok" : "chip--bad")}>
                  {s.success ? "Successful" : "Failed attempt"}
                </span>
              </li>
            ))}
          </ul>
        </DataState>

        <p className="settings__hint">
          See a sign-in you don't recognise? Contact IT support straight away.
        </p>
      </div>
    </>
  );
}