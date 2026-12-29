"""Nextcloud WebDAV storage adapter. No local filesystem storage is supported."""
from __future__ import annotations

from urllib.parse import quote

import httpx

from .config import settings


class NextcloudStorageError(RuntimeError):
    """Raised when Nextcloud cannot complete a storage operation."""


class NextcloudStorage:
    def __init__(self) -> None:
        if not settings.nextcloud_url.strip():
            raise ValueError("NEXTCLOUD_URL is required")
        if not settings.nextcloud_username.strip():
            raise ValueError("NEXTCLOUD_USERNAME is required")
        if not settings.nextcloud_app_password.strip():
            raise ValueError("NEXTCLOUD_APP_PASSWORD is required")

        root = settings.nextcloud_url.rstrip("/")
        username = quote(settings.nextcloud_username, safe="")
        self.base_url = f"{root}/remote.php/dav/files/{username}/"
        self.auth = (settings.nextcloud_username, settings.nextcloud_app_password)
        self.timeout = httpx.Timeout(60.0, connect=15.0)

    @staticmethod
    def _clean_key(key: str) -> str:
        """Validate a relative WebDAV key and prevent traversal outside user root."""
        if not isinstance(key, str) or not key.strip():
            raise ValueError("A non-empty Nextcloud storage key is required")
        normalized = key.replace("\\", "/").strip("/")
        parts = normalized.split("/")
        if any(part in {"", ".", ".."} for part in parts):
            raise ValueError("Invalid Nextcloud storage key")
        if any("\x00" in part for part in parts):
            raise ValueError("Invalid character in Nextcloud storage key")
        return "/".join(parts)

    def _url(self, key: str = "") -> str:
        if not key:
            return self.base_url
        safe_key = self._clean_key(key)
        encoded = "/".join(quote(part, safe="") for part in safe_key.split("/"))
        return self.base_url + encoded

    def create_folder(self, folder_key: str) -> None:
        """Create a folder and any missing parents using WebDAV MKCOL."""
        safe_key = self._clean_key(folder_key)
        parts = safe_key.split("/")
        current = ""
        try:
            with httpx.Client(auth=self.auth, timeout=self.timeout, follow_redirects=True) as client:
                for part in parts:
                    current = f"{current}/{part}" if current else part
                    response = client.request("MKCOL", self._url(current))
                    if response.status_code in (201, 405):
                        # 405 commonly means the collection already exists.
                        # Verify it is actually a collection instead of silently
                        # accepting a file with the same name.
                        if response.status_code == 405:
                            check = client.request("PROPFIND", self._url(current), headers={"Depth": "0"})
                            if check.status_code != 207:
                                raise NextcloudStorageError(
                                    f"Nextcloud path exists but is not a folder: {current}"
                                )
                        continue
                    raise NextcloudStorageError(
                        f"Nextcloud could not create folder (HTTP {response.status_code})"
                    )
        except httpx.HTTPError as exc:
            raise NextcloudStorageError("Could not connect to Nextcloud") from exc

    def put(self, storage_key: str, data: bytes) -> None:
        """Upload bytes. Parent folders are created automatically."""
        safe_key = self._clean_key(storage_key)
        parent = "/".join(safe_key.split("/")[:-1])
        if parent:
            self.create_folder(parent)
        try:
            with httpx.Client(auth=self.auth, timeout=self.timeout, follow_redirects=True) as client:
                response = client.put(
                    self._url(safe_key),
                    content=data,
                    headers={"Content-Type": "application/octet-stream"},
                )
            if response.status_code not in (200, 201, 204):
                raise NextcloudStorageError(
                    f"Nextcloud upload failed (HTTP {response.status_code})"
                )
        except httpx.HTTPError as exc:
            raise NextcloudStorageError("Could not upload file to Nextcloud") from exc

    def get(self, storage_key: str) -> bytes:
        try:
            with httpx.Client(auth=self.auth, timeout=self.timeout, follow_redirects=True) as client:
                response = client.get(self._url(storage_key))
            if response.status_code != 200:
                raise NextcloudStorageError(
                    f"Nextcloud download failed (HTTP {response.status_code})"
                )
            return response.content
        except httpx.HTTPError as exc:
            raise NextcloudStorageError("Could not download file from Nextcloud") from exc

    def delete(self, storage_key: str) -> None:
        try:
            with httpx.Client(auth=self.auth, timeout=self.timeout, follow_redirects=True) as client:
                response = client.delete(self._url(storage_key))
            if response.status_code not in (200, 204, 404):
                raise NextcloudStorageError(
                    f"Nextcloud file deletion failed (HTTP {response.status_code})"
                )
        except httpx.HTTPError as exc:
            raise NextcloudStorageError("Could not delete file from Nextcloud") from exc

    def delete_folder(self, folder_key: str) -> None:
        try:
            with httpx.Client(auth=self.auth, timeout=self.timeout, follow_redirects=True) as client:
                response = client.delete(self._url(folder_key))
            if response.status_code not in (200, 204, 404):
                raise NextcloudStorageError(
                    f"Nextcloud folder deletion failed (HTTP {response.status_code})"
                )
        except httpx.HTTPError as exc:
            raise NextcloudStorageError("Could not delete folder from Nextcloud") from exc

    def health(self) -> None:
        """Verify WebDAV credentials and access to the configured user root."""
        try:
            with httpx.Client(auth=self.auth, timeout=self.timeout, follow_redirects=True) as client:
                response = client.request("PROPFIND", self.base_url, headers={"Depth": "0"})
            if response.status_code != 207:
                raise NextcloudStorageError(
                    f"Nextcloud WebDAV health check failed (HTTP {response.status_code})"
                )
        except httpx.HTTPError as exc:
            raise NextcloudStorageError("Could not connect to Nextcloud") from exc


# One application-wide adapter. The application intentionally has no local fallback.
storage = NextcloudStorage()
