import { request } from "./client";

export const getSummary = () => request("/dashboard/summary");
export const getRecentFiles = () => request("/files?sort=recent&limit=4");
export const getRecentMemos = () => request("/memos?box=inbox&sort=recent&limit=2");
export const getActivity = () => request("/activity?limit=4");