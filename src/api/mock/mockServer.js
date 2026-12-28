// In-browser fake backend, used only when VITE_USE_DEMO=true.
// It answers the same endpoints and returns the same shapes as docs/API.md,
// so switching to the real backend needs no changes in the pages.

import { ApiError } from "../errors";
import { DEMO_STORAGE_KEY } from "../demo";

const LATENCY_MS = 250; // small delay so loading states are visible

/* ---------- Helpers ---------- */
const isoAgo = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
const clone = (value) => JSON.parse(JSON.stringify(value));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------- Fixed sample data ---------- */
const DEPARTMENTS = [
  { id: "d_1", name: "Finance" },
  { id: "d_2", name: "Human Resources" },
  { id: "d_3", name: "Operations" },
  { id: "d_4", name: "Information Technology" },
  { id: "d_5", name: "Legal" },
  { id: "d_6", name: "Marketing" },
  { id: "d_7", name: "Sales" },
];

const ROLES = [
  { id: "r_1", name: "Staff" },
  { id: "r_2", name: "Officer" },
  { id: "r_3", name: "Senior Officer" },
  { id: "r_4", name: "Finance Manager" },
  { id: "r_5", name: "Department Head" },
];

const SESSIONS = [
  { id: "s_1", device: "Laptop · Chrome", place: "Office network", type: "laptop", current: true, minutesAgo: 0 },
  { id: "s_2", device: "Android phone · Chrome", place: "Mobile network", type: "phone", current: false, minutesAgo: 120 },
  { id: "s_3", device: "Windows desktop · Edge", place: "Office network", type: "laptop", current: false, minutesAgo: 1440 },
];

const SIGN_INS = [
  { id: "l_1", minutesAgo: 20, device: "Android phone · Chrome", success: true },
  { id: "l_2", minutesAgo: 60, device: "Laptop · Chrome", success: true },
  { id: "l_3", minutesAgo: 1000, device: "Windows desktop · Edge", success: false },
  { id: "l_4", minutesAgo: 2900, device: "Laptop · Chrome", success: true },
];

const SUMMARY = [
  { id: "approvals", label: "Pending Approvals", value: 8, note: "3 need your attention", tone: "orange" },
  { id: "memos", label: "Unread Memos", value: 12, note: "4 new since yesterday", tone: "blue" },
  { id: "files", label: "Files This Week", value: 24, note: "↑ 6 from last week", tone: "green" },
  { id: "acks", label: "Awaiting Acknowledgment", value: 5, note: "Review before 04 Dec", tone: "orange" },
];

const FILES = [
  { id: "f_1", name: "Q4 Financial Report 2026.pdf", type: "pdf", owner: "Sarah Johnson", minutesAgo: 90, status: "Approved" },
  { id: "f_2", name: "Budget Forecast 2027.xlsx", type: "xlsx", owner: "Michael Adeyemi", minutesAgo: 1500, status: "In Review" },
  { id: "f_3", name: "Vendor Payment Schedule.xlsx", type: "xlsx", owner: "Grace Okafor", minutesAgo: 1620, status: "Draft" },
  { id: "f_4", name: "Finance Policy Update.docx", type: "docx", owner: "David Chen", minutesAgo: 1700, status: "Submitted" },
  { id: "f_5", name: "Audit Checklist 2026.docx", type: "docx", owner: "Grace Okafor", minutesAgo: 3000, status: "Approved" },
];

const MEMOS = [
  { id: "m_1", title: "Year-end financial close schedule", from: "David Chen", minutesAgo: 400, status: "Announced" },
  { id: "m_2", title: "Updated expense reimbursement policy", from: "Human Resources", minutesAgo: 1500, status: "In Review" },
  { id: "m_3", title: "Vendor onboarding checklist", from: "Operations", minutesAgo: 3000, status: "Announced" },
];

const ACTIVITY = [
  { id: "a_1", type: "upload", who: "Michael Adeyemi", what: "Uploaded Budget Forecast 2027", minutesAgo: 12 },
  { id: "a_2", type: "approve", who: "David Chen", what: "Approved Q4 Financial Report", minutesAgo: 48 },
  { id: "a_3", type: "version", who: "Grace Okafor", what: "Added a new version to Payment Schedule", minutesAgo: 60 },
  { id: "a_4", type: "memo", who: "You", what: "Acknowledged the year-end memo", minutesAgo: 1450 },
  { id: "a_5", type: "upload", who: "Sarah Johnson", what: "Uploaded Q4 Financial Report 2026", minutesAgo: 2900 },
];

const NOTIFICATIONS = [
  { id: "n_1", type: "approval", title: "Approval requested", text: "The Q4 Budget Review Meeting memo is waiting for your approval.", minutesAgo: 10, link: "/approvals" },
  { id: "n_2", type: "memo", title: "New memo from HR", text: "Updated Expense Policy has been sent to Finance.", minutesAgo: 60, link: "/memos" },
  { id: "n_3", type: "file", title: "File shared with you", text: "Operations shared Year-End Closing Schedule.xlsx with Finance.", minutesAgo: 180, link: "/files" },
  { id: "n_4", type: "memo", title: "Acknowledgment needed", text: "Please confirm you have read the Year-End Closing Schedule memo.", minutesAgo: 1440, link: "/memos" },
  { id: "n_5", type: "approval", title: "Memo approved", text: "Your Vendor Payment Policy memo was approved.", minutesAgo: 2880, link: "/memos" },
];

/* ---------- Changeable state (saved in the browser) ---------- */
function defaultState() {
  return {
    signedIn: false,
    user: {
      id: "u_1",
      name: "Sarah Johnson",
      email: "sarah.johnson@babcockgroup.com",
      phone: "+234 800 000 0000",
      employeeId: "BIG-0142",
      department: "Finance",
      departmentId: "d_1",
      role: "Finance Manager",
      roleId: "r_4",
      joinedAt: "2022-03-01T00:00:00Z",
    },
    twoFactor: { enabled: false },
    notificationSettings: {
      memos: { inApp: true, email: true },
      approvals: { inApp: true, email: true },
      acknowledgments: { inApp: true, email: true },
      files: { inApp: true, email: false },
    },
    endedSessionIds: [],
    readNotificationIds: ["n_5"],
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(DEMO_STORAGE_KEY);
    if (saved) return { ...defaultState(), ...JSON.parse(saved) };
  } catch {
    /* fall through to defaults */
  }
  return defaultState();
}

let state = loadState();

function persist() {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: changes last until the page reloads */
  }
}

function requireAuth() {
  if (!state.signedIn) throw new ApiError(401, "Please sign in.");
}

function limited(items, query) {
  const limit = Number(query.get("limit")) || undefined;
  return items.slice(0, limit);
}

/* ---------- Handlers (one per endpoint) ---------- */
function login({ body }) {
  const { email, password } = body ?? {};
  if (!email || !password) throw new ApiError(422, "Enter your work email and password.");
  // Demo rule: the password "wrong" simulates a failed sign-in
  if (password === "wrong") throw new ApiError(401, "Invalid email or password");
  state.signedIn = true;
  persist();
  return { user: state.user };
}

function me() {
  requireAuth();
  return { user: state.user };
}

function logout() {
  state.signedIn = false;
  persist();
  return null;
}

function forgotPassword() {
  return null; // always succeeds, like the real endpoint
}

function updateMe({ body }) {
  requireAuth();
  const { name, phone, departmentId, roleId } = body ?? {};
  const user = state.user;

  if (name !== undefined) {
    if (!String(name).trim()) throw new ApiError(422, "Your name can't be empty.");
    user.name = String(name).trim();
  }
  if (phone !== undefined) user.phone = phone;

  if (departmentId !== undefined) {
    const department = DEPARTMENTS.find((d) => String(d.id) === String(departmentId));
    if (!department) throw new ApiError(422, "That department doesn't exist.");
    user.departmentId = department.id;
    user.department = department.name;
  }

  if (roleId !== undefined) {
    const role = ROLES.find((r) => String(r.id) === String(roleId));
    if (!role) throw new ApiError(422, "That role doesn't exist.");
    user.roleId = role.id;
    user.role = role.name;
  }

  persist();
  return { user };
}

function listSessions() {
  requireAuth();
  return {
    data: SESSIONS.filter((s) => !state.endedSessionIds.includes(s.id)).map((s) => ({
      id: s.id,
      device: s.device,
      place: s.place,
      type: s.type,
      current: s.current,
      lastActive: isoAgo(s.minutesAgo),
    })),
  };
}

function endSession({ params }) {
  requireAuth();
  const [id] = params;
  const session = SESSIONS.find((s) => s.id === id);
  if (!session) throw new ApiError(404, "Session not found.");
  if (session.current) throw new ApiError(400, "You can't end the session you are using.");
  if (!state.endedSessionIds.includes(id)) state.endedSessionIds.push(id);
  persist();
  return null;
}

function endOtherSessions({ query }) {
  requireAuth();
  if (query.get("others") !== "true") throw new ApiError(400, "Add ?others=true to end other sessions.");
  state.endedSessionIds = SESSIONS.filter((s) => !s.current).map((s) => s.id);
  persist();
  return null;
}

function listSignIns() {
  requireAuth();
  return { data: SIGN_INS.map((s) => ({ id: s.id, at: isoAgo(s.minutesAgo), device: s.device, success: s.success })) };
}

function getTwoFactor() {
  requireAuth();
  return state.twoFactor;
}

function setTwoFactor({ body }) {
  requireAuth();
  state.twoFactor = { enabled: Boolean(body?.enabled) };
  persist();
  return state.twoFactor;
}

function getNotificationSettings() {
  requireAuth();
  return state.notificationSettings;
}

function saveNotificationSettings({ body }) {
  requireAuth();
  if (!body || typeof body !== "object") throw new ApiError(422, "Invalid notification settings.");
  state.notificationSettings = body;
  persist();
  return state.notificationSettings;
}

const listDepartments = () => ({ data: DEPARTMENTS });
const listRoles = () => ({ data: ROLES });

function summary() {
  requireAuth();
  return { data: SUMMARY };
}

function listFiles({ query }) {
  requireAuth();
  const data = FILES.map(({ minutesAgo, ...file }) => ({ ...file, updatedAt: isoAgo(minutesAgo) }));
  return { data: limited(data, query) };
}

function listMemos({ query }) {
  requireAuth();
  const data = MEMOS.map(({ minutesAgo, ...memo }) => ({ ...memo, sentAt: isoAgo(minutesAgo) }));
  return { data: limited(data, query) };
}

function listActivity({ query }) {
  requireAuth();
  const data = ACTIVITY.map(({ minutesAgo, ...item }) => ({ ...item, at: isoAgo(minutesAgo) }));
  return { data: limited(data, query) };
}

function listNotifications({ query }) {
  requireAuth();
  const data = NOTIFICATIONS.map(({ minutesAgo, ...n }) => ({
    ...n,
    at: isoAgo(minutesAgo),
    read: state.readNotificationIds.includes(n.id),
  }));
  return { data: limited(data, query) };
}

function markNotificationRead({ params }) {
  requireAuth();
  const [id] = params;
  if (!NOTIFICATIONS.some((n) => n.id === id)) throw new ApiError(404, "Notification not found.");
  if (!state.readNotificationIds.includes(id)) state.readNotificationIds.push(id);
  persist();
  return null;
}

function markAllNotificationsRead() {
  requireAuth();
  state.readNotificationIds = NOTIFICATIONS.map((n) => n.id);
  persist();
  return null;
}

/* ---------- Route table: [method, path pattern, handler] ---------- */
const routes = [
  ["POST", /^\/auth\/login$/, login],
  ["GET", /^\/auth\/me$/, me],
  ["POST", /^\/auth\/logout$/, logout],
  ["POST", /^\/auth\/forgot-password$/, forgotPassword],

  ["PATCH", /^\/users\/me$/, updateMe],
  ["GET", /^\/users\/me\/sessions$/, listSessions],
  ["DELETE", /^\/users\/me\/sessions$/, endOtherSessions],
  ["DELETE", /^\/users\/me\/sessions\/([^/]+)$/, endSession],
  ["GET", /^\/users\/me\/sign-ins$/, listSignIns],
  ["GET", /^\/users\/me\/two-factor$/, getTwoFactor],
  ["PUT", /^\/users\/me\/two-factor$/, setTwoFactor],
  ["GET", /^\/users\/me\/notification-settings$/, getNotificationSettings],
  ["PUT", /^\/users\/me\/notification-settings$/, saveNotificationSettings],

  ["GET", /^\/departments$/, listDepartments],
  ["GET", /^\/roles$/, listRoles],

  ["GET", /^\/dashboard\/summary$/, summary],
  ["GET", /^\/files$/, listFiles],
  ["GET", /^\/memos$/, listMemos],
  ["GET", /^\/activity$/, listActivity],

  ["GET", /^\/notifications$/, listNotifications],
  ["PATCH", /^\/notifications\/([^/]+)\/read$/, markNotificationRead],
  ["POST", /^\/notifications\/read-all$/, markAllNotificationsRead],
];

/* ---------- Entry point used by src/api/client.js ---------- */
export async function mockRequest(path, { method = "GET", body } = {}) {
  await sleep(LATENCY_MS);

  const [pathname, queryString = ""] = path.split("?");
  const query = new URLSearchParams(queryString);
  const route = routes.find(([m, pattern]) => m === method && pattern.test(pathname));

  if (!route) {
    throw new ApiError(404, `Demo mode has no handler for ${method} ${pathname}.`);
  }

  const [, pattern, handler] = route;
  const params = pathname.match(pattern).slice(1);

  try {
    const result = handler({ body, query, params });
    return result === undefined || result === null ? null : clone(result);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      window.dispatchEvent(new Event("auth:expired")); // same as the real client
    }
    throw err;
  }
}