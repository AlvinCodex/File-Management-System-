# API contract

Base URL: `/api/v1`. All bodies are JSON unless stated.

## Conventions

- **Auth:** the server sets an httpOnly session cookie on login. The frontend sends
  `credentials: "include"` on every request.
- **Lists:** `{ "data": [ ... ] }`, with optional `page`, `pageSize`, `total`.
- **Errors:** `{ "message": "Readable text", "errors": { "field": "problem" } }`.
  `message` is shown to the user as is.
- **Status codes:** 200 OK, 204 no content, 400 bad input, 401 not signed in,
  403 not allowed, 404 not found, 422 validation, 500 server error.
- **Dates:** ISO 8601 in UTC, for example `2026-12-02T09:15:00Z`. The frontend formats them.
- **IDs:** strings or numbers, used as is.

## Department rules (the backend must enforce these)

1. Every file, folder and memo belongs to a department; every user belongs to one.
2. A user only sees records of their own department, plus records explicitly shared with
   or addressed to it. Apply this in one shared place (middleware or query scope).
3. The frontend never sends a department to scope data. Read it from the session.
4. Opening another department's record by ID returns **404**, not 403.
5. Uploads take the department from the session, never from the request body.
6. Log denied attempts in the audit log.

**Decision needed:** `PATCH /users/me` currently accepts `departmentId` and `roleId`, because the
Settings page lets users pick them. This lets a user move into any department, which defeats
rule 2. Recommended: only apply `name` and `phone` immediately, and put department and role
changes in a pending request that IT or an admin approves. Return the unchanged user until
approved.

## User object

```json
{
  "id": "u_123",
  "name": "Sarah Johnson",
  "email": "sarah.johnson@babcockgroup.com",
  "phone": "+234 800 000 0000",
  "employeeId": "BIG-0142",
  "department": "Finance",
  "departmentId": "d_1",
  "role": "Finance Manager",
  "roleId": "r_4",
  "joinedAt": "2022-03-01T00:00:00Z"
}
```

## Endpoints used by the app today

The demo mock (`src/api/mock/mockServer.js`) implements every endpoint below with the same shapes.

### Authentication

| Method | Path | Body | Success response |
|---|---|---|---|
| POST | `/auth/login` | `{ email, password, remember }` | `200 { user }` and sets the cookie. Wrong credentials: `401 { message: "Invalid email or password" }` |
| GET | `/auth/me` | none | `200 { user }`, or `401` |
| POST | `/auth/logout` | none | `204` |
| POST | `/auth/forgot-password` | `{ email }` | Always `204`, whether or not the email exists |

### Profile and account

| Method | Path | Body | Response |
|---|---|---|---|
| PATCH | `/users/me` | `{ name, phone, departmentId, roleId }` | `200 { user }` (see decision above) |
| GET | `/users/me/sessions` | none | `{ data: [{ id, device, place, lastActive, current, type }] }`, `type` is `laptop` or `phone` |
| DELETE | `/users/me/sessions/:id` | none | `204` |
| DELETE | `/users/me/sessions?others=true` | none | `204`, ends every session except the current one |
| GET | `/users/me/sign-ins` | none | `{ data: [{ id, at, device, success }] }` |
| GET | `/users/me/two-factor` | none | `{ enabled: boolean }` |
| PUT | `/users/me/two-factor` | `{ enabled }` | `{ enabled }` |
| GET | `/users/me/notification-settings` | none | see below |
| PUT | `/users/me/notification-settings` | same shape as the GET response | same shape |

Notification settings shape (keys are fixed, values are booleans):
```json
{
  "memos": { "inApp": true, "email": true },
  "approvals": { "inApp": true, "email": true },
  "acknowledgments": { "inApp": true, "email": true },
  "files": { "inApp": true, "email": false }
}
```

Passwords are managed by IT, so there is no change-password endpoint for users.

### Lookups

| Method | Path | Response |
|---|---|---|
| GET | `/departments` | `{ data: [{ id, name }] }` |
| GET | `/roles` | `{ data: [{ id, name }] }` |

### Overview page

| Method | Path | Response item |
|---|---|---|
| GET | `/dashboard/summary` | `{ id, label, value, note, tone }`. `id` is one of `approvals`, `memos`, `files`, `acks`. `value` is a number. `tone` is `orange`, `blue` or `green`. |
| GET | `/files?sort=recent&limit=4` | `{ id, name, type, owner, updatedAt, status }`. `type` is `pdf`, `xlsx`, `docx` or other. |
| GET | `/memos?box=inbox&sort=recent&limit=2` | `{ id, title, from, sentAt, status }` |
| GET | `/activity?limit=4` | `{ id, type, who, what, at }`. `type` is `upload`, `approve`, `version` or `memo`. |

`status` for files and memos is one of: `Draft`, `Submitted`, `In Review`, `Approved`,
`Rejected`, `Announced`, `Archived`.

### Notifications (bell menu)

| Method | Path | Response |
|---|---|---|
| GET | `/notifications?limit=10` | `{ data: [{ id, type, title, text, at, read, link }] }`. `type` is `memo`, `approval` or `file`. `link` is a frontend route such as `/memos`. |
| PATCH | `/notifications/:id/read` | `204` |
| POST | `/notifications/read-all` | `204` |

## Planned (buttons exist, screens not built yet)

| Area | Endpoints |
|---|---|
| Files | `GET/POST /files`, `GET/PATCH/DELETE /files/:id`, `GET /files/:id/download`, `POST /files/:id/share`, versions |
| Memos | `GET/POST /memos`, `GET /memos/:id`, `POST /memos/:id/submit`, `/approve`, `/reject`, `/acknowledge`, `GET /memos/:id/acknowledgments`, `POST /memos/:id/remind` |
| Approvals | `GET /approvals` |
| Search | `GET /search?q=` |
| Admin | `/users`, `/departments`, `/roles`, `/categories`, `GET /audit-logs` |