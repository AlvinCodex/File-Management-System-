# Babcock File Management and Memo System (frontend)

React + Vite frontend for the department-scoped file and memo system.
Every screen reads from the API. The API can be a real backend or the built-in
demo mock. The API contract is in [docs/API.md](docs/API.md).

## Setup

Requires Node 20 or newer.

```bash
git clone <repo-url>
cd babcock-fms
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173. To test on a phone, use `npm run dev -- --host`
and open the Network address on the same Wi-Fi.

## Demo mode

Set `VITE_USE_DEMO=true` in `.env` to run without a backend. A mock server in
`src/api/mock/mockServer.js` answers every endpoint in `docs/API.md` with sample data,
so the whole UI can be tested before the backend exists.

- Sign in with any email and password. The password `wrong` simulates a failed sign-in.
- Changes (profile, notification settings, read notifications) are saved in the browser.
  "Reset demo data" on the login page clears them.
- Set `VITE_USE_DEMO=false` to talk to the real backend. Restart `npm run dev` after changing `.env`.
- Never enable demo mode in a production deployment.
- When an endpoint changes, update `docs/API.md` and `mockServer.js` together.

## Backend connection

- `vite.config.js` proxies `/api` to `http://localhost:4000`.
  Change the port there if the backend runs elsewhere.
- Production: serve the frontend and API from the same domain, or enable CORS
  with credentials on the API.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | Check code with ESLint |

## Structure

```
src/
  api/          One file per API area. All fetch calls live here.
    mock/       Demo mock server (used only when VITE_USE_DEMO=true)
  components/   Reusable UI pieces
  context/      Auth state
  hooks/        Shared hooks (useFetch)
  layouts/      AuthLayout, AppLayout, Sidebar, Topbar, NotificationMenu
  pages/        auth, dashboard, overview, profile, settings
  routes/       ProtectedRoute
  styles/       One CSS file per area
  utils/        Formatting helpers
```

## Rules

- Never call `fetch` inside a page. Add a function in `src/api/` and use it.
- The frontend never sends a department to scope data. The backend reads it from the session.
- Branch from `main`, open a pull request, get one review before merging.