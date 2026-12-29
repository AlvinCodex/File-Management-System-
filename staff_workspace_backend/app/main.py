from pathlib import Path
from urllib.parse import quote
from uuid import uuid4

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .config import settings
from .db import db
from .models import (
    Activity,
    Department,
    Discussion,
    Document,
    Grant,
    Invitation,
    Member,
    Project,
    Task,
    User,
)
from .security import current, passwords, require, token
from .storage import storage

app = FastAPI(
    title="Staff Workspace API",
    version="0.3.0",
    description=(
        "Staff Workspace API. Supabase PostgreSQL stores application data; "
        "Nextcloud is the exclusive document storage provider."
    ),
)

origins = [item.strip() for item in settings.cors_origins.split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API = "/api/v1"
ROLES = {
    "TECHNICAL_ADMIN",
    "MANAGEMENT",
    "DEPARTMENT_HEAD",
    "DEPUTY_HOD",
    "NORMAL_USER",
}
PROJECT_CREATORS = {"DEPARTMENT_HEAD", "DEPUTY_HOD"}


# ---------------------------------------------------------------------------
# Shared helpers
# ---------------------------------------------------------------------------
def write_activity(session: Session, user: User, action: str) -> None:
    session.add(Activity(user_id=user.id, action=action))


def commit_or_conflict(session: Session) -> None:
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(
            status_code=409,
            detail="A conflicting or duplicate record already exists.",
        ) from exc


def public_user(user: User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "role": user.role,
        "department_id": user.department_id,
    }


def get_project(session: Session, project_id: int) -> Project:
    project = session.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Collaboration not found")
    return project


def is_member(session: Session, project: Project, user: User) -> bool:
    return session.get(Member, (project.id, user.id)) is not None


def require_member(session: Session, project: Project, user: User) -> None:
    if not is_member(session, project, user):
        raise HTTPException(status_code=403, detail="Collaboration membership required")


def require_project_creator(project: Project, user: User) -> None:
    if project.owner_id != user.id:
        raise HTTPException(
            status_code=403,
            detail="Only the collaboration creator can manage its members.",
        )


def can_read_document(session: Session, document: Document, user: User) -> bool:
    if document.owner_id == user.id:
        return True
    if session.get(Grant, (document.id, user.id)) is not None:
        return True
    if document.project_id is not None:
        return session.get(Member, (document.project_id, user.id)) is not None
    return False


def safe_filename(filename: str | None) -> str:
    # Path.name strips client-supplied directory components.
    name = Path(filename or "upload.bin").name.strip()
    if not name or name in {".", ".."}:
        return "upload.bin"
    return name[:255]


def nextcloud_error(exc: Exception) -> HTTPException:
    return HTTPException(
        status_code=502,
        detail="Nextcloud file storage is unavailable. Check the Nextcloud connection.",
    )


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------
class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=100, pattern=r"^[A-Za-z0-9_.-]+$")
    password: str = Field(min_length=12, max_length=128)
    role: str
    department_id: int | None = None


class DepartmentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)


class CollaborationCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)


class InvitationCreate(BaseModel):
    username: str = Field(min_length=3, max_length=100)


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)


class DiscussionCreate(BaseModel):
    message: str = Field(min_length=1, max_length=10000)


# ---------------------------------------------------------------------------
# Health and system status
# ---------------------------------------------------------------------------
@app.get("/health")
def health():
    return {
        "status": "ok",
        "environment": settings.app_env,
        "database": "supabase_postgresql",
        "file_storage": "nextcloud",
    }


@app.get(API + "/system/storage")
def storage_status(user: User = Depends(current)):
    require(user, "TECHNICAL_ADMIN")
    try:
        storage.health()
    except Exception as exc:
        raise nextcloud_error(exc) from exc
    return {"provider": "nextcloud", "status": "connected"}


# ---------------------------------------------------------------------------
# Authentication
# ---------------------------------------------------------------------------
@app.post(API + "/auth/login")
def login(
    form: OAuth2PasswordRequestForm = Depends(),
    session: Session = Depends(db),
):
    user = session.scalar(select(User).where(User.username == form.username))
    if user is None or not passwords.verify(form.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    write_activity(session, user, "auth.login")
    commit_or_conflict(session)
    return {
        "access_token": token(user),
        "token_type": "bearer",
        "user": public_user(user),
    }


@app.get(API + "/auth/me")
def me(user: User = Depends(current)):
    return public_user(user)


# ---------------------------------------------------------------------------
# Departments and users
# ---------------------------------------------------------------------------
@app.post(API + "/admin/departments", status_code=201)
def create_department(
    body: DepartmentCreate,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    require(user, "TECHNICAL_ADMIN", "MANAGEMENT")
    department = Department(name=body.name.strip())
    session.add(department)
    session.flush()
    write_activity(session, user, "department.created")
    commit_or_conflict(session)
    return {"id": department.id, "name": department.name}


@app.get(API + "/departments")
def list_departments(
    user: User = Depends(current),
    session: Session = Depends(db),
):
    departments = session.scalars(select(Department).order_by(Department.name))
    return [{"id": item.id, "name": item.name} for item in departments]


@app.post(API + "/admin/users", status_code=201)
def create_user(
    body: UserCreate,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    require(user, "TECHNICAL_ADMIN")
    if body.role not in ROLES:
        raise HTTPException(status_code=422, detail="Invalid role")
    if body.department_id is not None and session.get(Department, body.department_id) is None:
        raise HTTPException(status_code=404, detail="Department not found")
    if body.role in PROJECT_CREATORS | {"NORMAL_USER"} and body.department_id is None:
        raise HTTPException(status_code=422, detail="A department is required for this role")

    new_user = User(
        username=body.username.strip(),
        password_hash=passwords.hash(body.password),
        role=body.role,
        department_id=body.department_id,
    )
    session.add(new_user)
    session.flush()
    write_activity(session, user, "user.created")
    commit_or_conflict(session)
    return public_user(new_user)


@app.get(API + "/admin/users")
def list_users(
    user: User = Depends(current),
    session: Session = Depends(db),
):
    require(user, "TECHNICAL_ADMIN", "MANAGEMENT")
    users = session.scalars(select(User).order_by(User.username))
    return [public_user(item) for item in users]


# ---------------------------------------------------------------------------
# Collaborations and membership
# ---------------------------------------------------------------------------
@app.post(API + "/projects", status_code=201)
def create_collaboration(
    body: CollaborationCreate,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    if user.role not in PROJECT_CREATORS:
        raise HTTPException(
            status_code=403,
            detail="Only the Department Head or Deputy HOD can create a collaboration.",
        )
    if user.department_id is None:
        raise HTTPException(status_code=422, detail="Your account must belong to a department")

    # This implementation requires Project.storage_folder_key in models.py.
    project = Project(
        name=body.name.strip(),
        owner_id=user.id,
        department_id=user.department_id,
        storage_folder_key=None,
    )
    session.add(project)
    session.flush()  # Obtain the project ID before creating its Nextcloud folder.

    folder_key = f"Collaborations/Project-{project.id}"
    try:
        storage.create_folder(folder_key)
    except Exception as exc:
        session.rollback()
        raise nextcloud_error(exc) from exc

    project.storage_folder_key = folder_key
    session.add(Member(project_id=project.id, user_id=user.id))
    write_activity(session, user, "collaboration.created")
    try:
        session.commit()
    except Exception:
        session.rollback()
        try:
            storage.delete_folder(folder_key)
        except Exception:
            pass
        raise HTTPException(status_code=500, detail="Could not save collaboration metadata")

    return {
        "id": project.id,
        "name": project.name,
        "owner_id": project.owner_id,
        "department_id": project.department_id,
        "folder_created": True,
    }


@app.get(API + "/projects")
def list_collaborations(
    user: User = Depends(current),
    session: Session = Depends(db),
):
    projects = session.scalars(
        select(Project)
        .join(Member, Member.project_id == Project.id)
        .where(Member.user_id == user.id)
        .order_by(Project.id.desc())
    )
    return [
        {
            "id": item.id,
            "name": item.name,
            "owner_id": item.owner_id,
            "department_id": item.department_id,
        }
        for item in projects
    ]


@app.post(API + "/projects/{project_id}/invitations", status_code=201)
def invite_to_collaboration(
    project_id: int,
    body: InvitationCreate,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    project = get_project(session, project_id)
    require_project_creator(project, user)

    invited_user = session.scalar(select(User).where(User.username == body.username))
    if invited_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if invited_user.department_id != project.department_id:
        raise HTTPException(status_code=422, detail="Invitees must belong to the collaboration department")
    if is_member(session, project, invited_user):
        raise HTTPException(status_code=409, detail="User is already a collaboration member")

    existing = session.scalar(
        select(Invitation).where(
            Invitation.project_id == project_id,
            Invitation.user_id == invited_user.id,
        )
    )
    if existing is not None and not existing.accepted:
        raise HTTPException(status_code=409, detail="An invitation is already pending")
    if existing is not None:
        session.delete(existing)
        session.flush()

    invitation = Invitation(project_id=project_id, user_id=invited_user.id, accepted=False)
    session.add(invitation)
    write_activity(session, user, "collaboration.invitation_created")
    commit_or_conflict(session)
    return {
        "id": invitation.id,
        "project_id": project_id,
        "invited_username": invited_user.username,
        "status": "pending",
    }


@app.get(API + "/invitations")
def list_pending_invitations(
    user: User = Depends(current),
    session: Session = Depends(db),
):
    invitations = session.scalars(
        select(Invitation).where(
            Invitation.user_id == user.id,
            Invitation.accepted.is_(False),
        )
    )
    results = []
    for invitation in invitations:
        project = session.get(Project, invitation.project_id)
        if project is not None:
            results.append({
                "id": invitation.id,
                "project_id": project.id,
                "project_name": project.name,
            })
    return results


@app.post(API + "/invitations/{invitation_id}/accept")
def accept_invitation(
    invitation_id: int,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    invitation = session.get(Invitation, invitation_id)
    if invitation is None or invitation.user_id != user.id:
        raise HTTPException(status_code=404, detail="Invitation not found")
    if invitation.accepted:
        raise HTTPException(status_code=409, detail="Invitation already accepted")

    project = get_project(session, invitation.project_id)
    if user.department_id != project.department_id:
        raise HTTPException(status_code=403, detail="Your department does not match this collaboration")

    invitation.accepted = True
    session.add(Member(project_id=project.id, user_id=user.id))
    write_activity(session, user, "collaboration.invitation_accepted")
    commit_or_conflict(session)
    return {"accepted": True, "project_id": project.id, "project_name": project.name}


@app.get(API + "/projects/{project_id}/members")
def list_collaboration_members(
    project_id: int,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    project = get_project(session, project_id)
    require_member(session, project, user)
    members = session.scalars(
        select(User)
        .join(Member, Member.user_id == User.id)
        .where(Member.project_id == project_id)
        .order_by(User.username)
    )
    return [public_user(item) for item in members]


@app.delete(API + "/projects/{project_id}/members/{user_id}")
def remove_collaboration_member(
    project_id: int,
    user_id: int,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    project = get_project(session, project_id)
    require_project_creator(project, user)
    if user_id == project.owner_id:
        raise HTTPException(status_code=422, detail="The collaboration creator cannot remove themselves")
    membership = session.get(Member, (project_id, user_id))
    if membership is None:
        raise HTTPException(status_code=404, detail="Collaboration member not found")
    session.delete(membership)
    write_activity(session, user, "collaboration.member_removed")
    commit_or_conflict(session)
    return {"removed": True, "project_id": project_id, "user_id": user_id}


# ---------------------------------------------------------------------------
# Collaboration tasks and discussions
# ---------------------------------------------------------------------------
@app.post(API + "/projects/{project_id}/tasks", status_code=201)
def create_task(
    project_id: int,
    body: TaskCreate,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    project = get_project(session, project_id)
    require_member(session, project, user)
    task = Task(project_id=project_id, title=body.title.strip())
    session.add(task)
    write_activity(session, user, "collaboration.task_created")
    commit_or_conflict(session)
    return {"id": task.id, "title": task.title, "project_id": project_id}


@app.get(API + "/projects/{project_id}/tasks")
def list_tasks(
    project_id: int,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    project = get_project(session, project_id)
    require_member(session, project, user)
    tasks = session.scalars(
        select(Task).where(Task.project_id == project_id).order_by(Task.id)
    )
    return [{"id": item.id, "title": item.title} for item in tasks]


@app.post(API + "/projects/{project_id}/discussions", status_code=201)
def create_discussion(
    project_id: int,
    body: DiscussionCreate,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    project = get_project(session, project_id)
    require_member(session, project, user)
    discussion = Discussion(
        project_id=project_id,
        author_id=user.id,
        message=body.message.strip(),
    )
    session.add(discussion)
    write_activity(session, user, "collaboration.discussion_created")
    commit_or_conflict(session)
    return {"id": discussion.id, "message": discussion.message, "author_id": user.id}


@app.get(API + "/projects/{project_id}/discussions")
def list_discussions(
    project_id: int,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    project = get_project(session, project_id)
    require_member(session, project, user)
    discussions = session.scalars(
        select(Discussion)
        .where(Discussion.project_id == project_id)
        .order_by(Discussion.id)
    )
    return [
        {"id": item.id, "author_id": item.author_id, "message": item.message}
        for item in discussions
    ]


# ---------------------------------------------------------------------------
# Documents: Nextcloud stores bytes; Supabase stores document metadata only.
# ---------------------------------------------------------------------------
@app.post(API + "/documents", status_code=201)
def upload_document(
    file: UploadFile = File(...),
    project_id: int | None = Form(None),
    user: User = Depends(current),
    session: Session = Depends(db),
):
    project = None
    if project_id is not None:
        project = get_project(session, project_id)
        require_member(session, project, user)
        if not project.storage_folder_key:
            raise HTTPException(status_code=500, detail="Collaboration Nextcloud folder is not configured")
        parent_key = project.storage_folder_key
    else:
        parent_key = f"Personal/User-{user.id}"

    filename = safe_filename(file.filename)
    max_bytes = settings.max_upload_mb * 1024 * 1024
    data = file.file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Maximum file size is {settings.max_upload_mb} MB",
        )
    if not data:
        raise HTTPException(status_code=422, detail="Empty files are not allowed")

    # UUID prevents collisions and prevents the supplied filename becoming a path.
    storage_key = f"{parent_key}/{uuid4().hex}_{filename}"
    try:
        storage.put(storage_key, data)
    except Exception as exc:
        raise nextcloud_error(exc) from exc

    document = Document(
        owner_id=user.id,
        project_id=project_id,
        name=filename,
        storage_key=storage_key,
    )
    session.add(document)
    write_activity(session, user, "document.uploaded")
    try:
        session.commit()
    except Exception as exc:
        session.rollback()
        try:
            storage.delete(storage_key)
        except Exception:
            pass
        raise HTTPException(status_code=500, detail="Could not save document metadata") from exc

    return {
        "id": document.id,
        "name": document.name,
        "project_id": document.project_id,
        "owner_id": document.owner_id,
        "storage_provider": "nextcloud",
    }


@app.get(API + "/documents")
def list_documents(
    user: User = Depends(current),
    session: Session = Depends(db),
):
    documents = session.scalars(select(Document).order_by(Document.id.desc()))
    visible = [item for item in documents if can_read_document(session, item, user)]
    return [
        {
            "id": item.id,
            "name": item.name,
            "project_id": item.project_id,
            "owner_id": item.owner_id,
        }
        for item in visible
    ]


@app.get(API + "/documents/{document_id}/download")
def download_document(
    document_id: int,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    document = session.get(Document, document_id)
    if document is None or not can_read_document(session, document, user):
        # Return 404 rather than revealing the existence of restricted documents.
        raise HTTPException(status_code=404, detail="Document not found")
    try:
        data = storage.get(document.storage_key)
    except Exception as exc:
        raise nextcloud_error(exc) from exc
    return Response(
        content=data,
        media_type="application/octet-stream",
        headers={
            "Content-Disposition": "attachment; filename*=UTF-8''"
            + quote(document.name, safe="")
        },
    )


@app.post(API + "/documents/{document_id}/permissions", status_code=201)
def grant_document_access(
    document_id: int,
    body: InvitationCreate,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    document = session.get(Document, document_id)
    if document is None or document.owner_id != user.id:
        raise HTTPException(status_code=404, detail="Document not found")
    if document.project_id is not None:
        raise HTTPException(
            status_code=422,
            detail="Use collaboration membership to manage access to collaboration documents.",
        )

    target = session.scalar(select(User).where(User.username == body.username))
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == user.id:
        raise HTTPException(status_code=422, detail="You already own this document")
    if session.get(Grant, (document_id, target.id)) is not None:
        raise HTTPException(status_code=409, detail="Access has already been granted")

    session.add(Grant(document_id=document_id, user_id=target.id))
    write_activity(session, user, "document.access_granted")
    commit_or_conflict(session)
    return {"granted": True, "document_id": document_id, "username": target.username, "access": "read"}


@app.delete(API + "/documents/{document_id}/permissions/{user_id}")
def revoke_document_access(
    document_id: int,
    user_id: int,
    user: User = Depends(current),
    session: Session = Depends(db),
):
    document = session.get(Document, document_id)
    if document is None or document.owner_id != user.id or document.project_id is not None:
        raise HTTPException(status_code=404, detail="Document not found")
    grant = session.get(Grant, (document_id, user_id))
    if grant is None:
        raise HTTPException(status_code=404, detail="Document access grant not found")
    session.delete(grant)
    write_activity(session, user, "document.access_revoked")
    commit_or_conflict(session)
    return {"revoked": True, "document_id": document_id, "user_id": user_id}


# ---------------------------------------------------------------------------
# History and audit
# ---------------------------------------------------------------------------
@app.get(API + "/history")
def personal_history(
    user: User = Depends(current),
    session: Session = Depends(db),
):
    rows = session.scalars(
        select(Activity)
        .where(Activity.user_id == user.id)
        .order_by(Activity.id.desc())
        .limit(100)
    )
    return [
        {"id": item.id, "action": item.action, "created_at": item.created_at}
        for item in rows
    ]


@app.get(API + "/audit-logs")
def audit_logs(
    user: User = Depends(current),
    session: Session = Depends(db),
):
    require(user, "MANAGEMENT", "TECHNICAL_ADMIN")
    rows = session.scalars(select(Activity).order_by(Activity.id.desc()).limit(100))
    return [
        {
            "id": item.id,
            "user_id": item.user_id,
            "action": item.action,
            "created_at": item.created_at,
        }
        for item in rows
    ]
