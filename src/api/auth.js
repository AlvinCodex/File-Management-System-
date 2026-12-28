import { request } from "./client";

export const login = (email, password, remember) =>
  request("/auth/login", { method: "POST", body: { email, password, remember } });

export const getMe = () => request("/auth/me");

export const logout = () => request("/auth/logout", { method: "POST" });

export const forgotPassword = (email) =>
  request("/auth/forgot-password", { method: "POST", body: { email } });