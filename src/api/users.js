import { request } from "./client";

export const updateMe = (changes) => request("/users/me", { method: "PATCH", body: changes });

export const getSessions = () => request("/users/me/sessions");
export const endSession = (id) => request(`/users/me/sessions/${id}`, { method: "DELETE" });
export const endOtherSessions = () => request("/users/me/sessions?others=true", { method: "DELETE" });
export const getSignIns = () => request("/users/me/sign-ins");

export const getTwoFactor = () => request("/users/me/two-factor");
export const setTwoFactor = (enabled) =>
  request("/users/me/two-factor", { method: "PUT", body: { enabled } });

export const getNotificationSettings = () => request("/users/me/notification-settings");
export const saveNotificationSettings = (settings) =>
  request("/users/me/notification-settings", { method: "PUT", body: settings });