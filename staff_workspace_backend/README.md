# Staff Workspace Backend — Supabase PostgreSQL + Nextcloud-only file storage

This is a demonstration backend for Staff Workspace. **Nextcloud is the only file-storage provider.**
There is no local-disk storage implementation, no storage-mode selector and no automatic fallback.

- FastAPI: runs on the Windows development PC.
- Supabase PostgreSQL: stores application records (users, roles, departments, projects, memberships, invitations, tasks, discussions, document metadata, grants and activity logs).
- Nextcloud: stores every uploaded file and its folder hierarchy through WebDAV.
- MariaDB in Docker: Nextcloud's own internal database. It is not the Staff Workspace application database.
- Swagger: `http://127.0.0.1:8000/docs`.

> Demonstration baseline, not production-approved. Use test accounts and non-confidential sample documents until security, backups, migrations and end-to-end tests are completed.

## 1. Prerequisites

- Python 3.11 or newer
- Docker Desktop, running
- A Supabase project
- VS Code or another editor

## 2. Configure Nextcloud's Docker database

In the extracted `staff_workspace_backend` folder, copy the Docker environment example:

```powershell
Copy-Item .env.docker.example .env.docker
```

Edit `.env.docker` and replace both example passwords with long, unique values. Do not reuse your Supabase password or the Nextcloud service-account password.

Docker Compose reads `.env` by default, not `.env.docker`. Start Nextcloud with the explicit env file:

```powershell
docker compose --env-file .env.docker up -d
docker compose ps
```

Wait until both `staff-nextcloud-db` and `staff-nextcloud` are running. Then open:

`http://localhost:8080`

Complete the Nextcloud initial setup page:

- Create a Nextcloud administrator account. This is not the Staff Workspace technical administrator.
- Database type: MySQL/MariaDB
- Database user: `nextcloud`
- Database password: the `NEXTCLOUD_DB_PASSWORD` value in `.env.docker`
- Database name: `nextcloud`
- Database host: `nextcloud-db`

The database values are for the Docker-internal connection. Do not use `localhost` as the database host from inside the Nextcloud container.

## 3. Create the Staff Workspace Nextcloud service account

In the Nextcloud web interface:

1. Sign in as the Nextcloud administrator.
2. Create a dedicated user, for example `staff_workspace_service`.
3. Sign in as that service user (or use the account security settings) and create an app password.
4. Keep the app password private. Do not give it to frontend users.

The FastAPI backend uses this account to access WebDAV. Staff Workspace user permissions are enforced by FastAPI before a file is downloaded; users should never receive the service-account credentials.

## 4. Configure Supabase PostgreSQL

1. Create or open your Supabase project.
2. In the dashboard, open **Connect** and choose **Session pooler**.
3. Copy the PostgreSQL connection URI and use the pooler username, host, port and database name supplied by Supabase.
4. In the application `.env`, use SQLAlchemy's psycopg URL form: `postgresql+psycopg://...`.
5. Keep `sslmode=require`. URL-encode special characters in the database password.

Example shape (replace every placeholder):

```env
DATABASE_URL=postgresql+psycopg://postgres.PROJECT_REF:URL_ENCODED_PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres?sslmode=require
```

Do not paste credentials into source code or commit `.env` to Git.

## 5. Configure the FastAPI application

Create the application environment file:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set:

- `DATABASE_URL`: your Supabase Session Pooler connection string.
- `JWT_SECRET`: a random secret of at least 32 characters. Generate one with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

- `NEXTCLOUD_URL=http://localhost:8080`
- `NEXTCLOUD_USERNAME=staff_workspace_service` (or the exact service username you created).
- `NEXTCLOUD_APP_PASSWORD`: the app password generated in Nextcloud.
- `APP_ENV=development`.

**All three Nextcloud settings are required.** The backend will not start with a missing Nextcloud URL, username or app password. This is intentional: there is no local storage fallback.

The app `.env` and `.env.docker` have different purposes:
- `.env`: FastAPI, Supabase and Nextcloud WebDAV credentials.
- `.env.docker`: MariaDB credentials used only by Docker Compose.

## 6. Install and run FastAPI on Windows

Open PowerShell in the `staff_workspace_backend` directory:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m app.init_db
python -m uvicorn app.main:app --reload
```

`app.init_db` creates the demo tables in Supabase and prompts you to create the first Staff Workspace Technical Administrator. It uses SQLAlchemy `create_all`, not a migration system. Do not use it to evolve a production database; add and apply Alembic migrations before production.

Open:
- API docs: `http://127.0.0.1:8000/docs`
- API health: `http://127.0.0.1:8000/health`
- Nextcloud storage check: `http://127.0.0.1:8000/health/storage`

The storage check should return `{"status":"connected","provider":"nextcloud"}`. If it returns HTTP 503, check Docker, Nextcloud readiness, the service username and app password.

## 7. How file storage works

1. The frontend sends the file to FastAPI using `POST /api/v1/documents`.
2. FastAPI authenticates the user and checks project membership when a project ID is supplied.
3. FastAPI writes the file to Nextcloud over WebDAV using the dedicated service account.
4. Supabase stores the document metadata and the internal Nextcloud storage key.
5. For downloads, FastAPI checks document ownership, explicit grants or project membership before retrieving the file from Nextcloud.
6. If Nextcloud is unavailable, the API returns a storage error. It does not write the file to the Windows PC.

The current document storage key is an internal path generated by the backend. The frontend must use document IDs and API endpoints; it must not construct WebDAV URLs or expose the service-account password.

**Existing records:** if an earlier version of this project uploaded files to the PC's local `./storage` directory, those files are not automatically copied into Nextcloud. Their metadata rows may still exist in Supabase, but downloads will fail until the files are manually migrated into the matching Nextcloud paths or the old records are cleaned up. New uploads use Nextcloud only.

## 8. Local demonstration workflow

1. Start Docker Desktop.
2. In the backend folder, run `docker compose --env-file .env.docker up -d`.
3. Confirm Nextcloud is available at `http://localhost:8080`.
4. Start FastAPI using the commands in section 6.
5. Open `http://127.0.0.1:8000/docs`.
6. Sign in with `POST /api/v1/auth/login`, then click **Authorize** in Swagger and enter the bearer token.
7. Create a department using `POST /api/v1/admin/departments`.
8. Create HOD, Deputy HOD and Normal User accounts using `POST /api/v1/admin/users`.
9. Sign in as HOD/Deputy HOD and create a collaboration project.
10. Invite a username, sign in as that invited user, list invitations and accept one.
11. Upload a sample document using `POST /api/v1/documents`.
12. Confirm the file appears in the Nextcloud service account's Files area.
13. Download through `GET /api/v1/documents/{document_id}/download`.
14. Test private document sharing and revocation using the permissions endpoints.
15. Test denied access with a user who is neither the owner, an explicitly granted user nor a project member.

## 9. Current roles

- `TECHNICAL_ADMIN`: user provisioning and technical administration. Does not automatically gain access to private documents.
- `MANAGEMENT`: department creation and audit-log visibility; no automatic private-document access.
- `DEPARTMENT_HEAD`: can create and own collaboration projects.
- `DEPUTY_HOD`: can create and own collaboration projects.
- `NORMAL_USER`: can participate in projects when invited and accepted.

Project invitation acceptance is performed by the invited account. Project members can access documents uploaded to that project. Private documents are visible to their owner and explicitly granted users.

## 10. API routes included

- `POST /api/v1/auth/login`, `GET /api/v1/auth/me`
- `POST /api/v1/admin/departments`, `GET /api/v1/departments`
- `POST /api/v1/admin/users`, `GET /api/v1/admin/users`
- `POST /api/v1/projects`, `GET /api/v1/projects`, `GET /api/v1/projects/{pid}/members`
- `POST /api/v1/projects/{pid}/invitations`, `GET /api/v1/invitations`, `POST /api/v1/invitations/{iid}/accept`
- `DELETE /api/v1/projects/{pid}/members/{uid}`
- `POST/GET /api/v1/projects/{pid}/tasks`
- `POST/GET /api/v1/projects/{pid}/discussions`
- `POST/GET /api/v1/documents`, `GET /api/v1/documents/{did}/download`
- `POST /api/v1/documents/{did}/permissions`, `DELETE /api/v1/documents/{did}/permissions/{uid}`
- `GET /api/v1/history`, `GET /api/v1/audit-logs`
- `GET /health`, `GET /health/storage`

## 11. Known limitations before production

This remains a demonstration baseline. It still needs:
- Alembic migrations and a documented migration/rollback process.
- Automated unit, authorization and Nextcloud integration tests.
- Email delivery, expiry and secure acceptance links for invitations.
- Password change/reset, refresh and revocable sessions.
- Folder management and collaboration-folder provisioning workflows.
- Document versioning, virus scanning and file-type policy.
- Pagination, stable response schemas and structured audit events.
- Backup/restore testing for both Supabase and Nextcloud file data.
- HTTPS reverse proxy, firewall rules, rate limiting, monitoring and a security review.

Activity records currently capture user/action/time only; they are not yet a complete immutable audit event model. Database and Nextcloud operations are not a distributed transaction; cleanup after a database failure is best-effort. Do not present this baseline as production-ready until these controls are implemented and tested.

## 12. Troubleshooting

**Nextcloud containers are not running**
```powershell
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs nextcloud
docker compose --env-file .env.docker logs nextcloud-db
```

**Nextcloud storage check returns HTTP 503**
- Confirm both containers are running and Nextcloud's first-run setup is complete.
- Confirm `NEXTCLOUD_URL` is `http://localhost:8080` when FastAPI runs directly on the same Windows PC.
- Confirm the service username and app password are correct.
- Restart FastAPI after changing `.env`.

**Supabase connection fails**
- Confirm the project is active and use the Session Pooler URI.
- Confirm the URL starts with `postgresql+psycopg://` and includes `?sslmode=require`.
- URL-encode special characters in the password.

**Reset demo data**
Use the Supabase SQL Editor only if you are certain the project contains no data you need. Never run destructive SQL against production data.
