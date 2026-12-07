import { Check, FileText, Folder, ShieldCheck } from "lucide-react";

// Demo data. Later this comes from the backend, already filtered to the user's department.

export const stats = [
  { id: "approvals", label: "Pending Approvals", value: 8, note: "3 need your attention", tone: "orange", icon: ShieldCheck, to: "/approvals" },
  { id: "memos", label: "Unread Memos", value: 12, note: "4 new since yesterday", tone: "blue", icon: FileText, to: "/memos" },
  { id: "files", label: "Files This Week", value: 24, note: "↑ 6 from last week", tone: "green", icon: Folder, to: "/files" },
  { id: "acks", label: "Awaiting Acknowledgment", value: 5, note: "Review before 04 Dec", tone: "orange", icon: Check, to: "/memos" },
];

export const recentFiles = [
  { id: 1, name: "Q4 Financial Report 2026.pdf", type: "pdf", owner: "Sarah Johnson", date: "02 Dec 2026", status: "Approved" },
  { id: 2, name: "Budget Forecast 2027.xlsx", type: "xlsx", owner: "Michael Adeyemi", date: "01 Dec 2026", status: "In Review" },
  { id: 3, name: "Vendor Payment Schedule.xlsx", type: "xlsx", owner: "Grace Okafor", date: "01 Dec 2026", status: "Draft" },
  { id: 4, name: "Finance Policy Update.docx", type: "docx", owner: "David Chen", date: "01 Dec 2026", status: "Submitted" },
];

export const recentMemos = [
  { id: 1, title: "Year-end financial close schedule", from: "David Chen", time: "Today, 9:15 AM", status: "Announced" },
  { id: 2, title: "Updated expense reimbursement policy", from: "Human Resources", time: "Yesterday", status: "In Review" },
];

export const activity = [
  { id: 1, type: "upload", who: "Michael Adeyemi", what: "Uploaded Budget Forecast 2027", time: "12 minutes ago" },
  { id: 2, type: "approve", who: "David Chen", what: "Approved Q4 Financial Report", time: "48 minutes ago" },
  { id: 3, type: "version", who: "Grace Okafor", what: "Added a new version to Payment Schedule", time: "1 hour ago" },
  { id: 4, type: "memo", who: "You", what: "Acknowledged the year-end memo", time: "Yesterday, 4:30 PM" },
];