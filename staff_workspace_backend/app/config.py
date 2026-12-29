from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    jwt_secret: str
    app_env: Literal["development", "production"] = "development"
    nextcloud_url: str = "http://localhost:8080"
    nextcloud_username: str
    nextcloud_app_password: str
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    max_upload_mb: int = 10

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()

if len(settings.jwt_secret) < 32:
    raise ValueError("JWT_SECRET must contain at least 32 characters")
if settings.max_upload_mb < 1:
    raise ValueError("MAX_UPLOAD_MB must be at least 1")
