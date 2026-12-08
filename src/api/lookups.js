import { request } from "./client";

export const getDepartments = () => request("/departments");
export const getRoles = () => request("/roles");