import { request } from "./client";

export const getNotifications = () => request("/notifications?limit=10");
export const markRead = (id) => request(`/notifications/${id}/read`, { method: "PATCH" });
export const markAllRead = () => request("/notifications/read-all", { method: "POST" });