"""Application configuration loaded from environment variables.

Defaults are tuned for local development so the stack boots with zero config.
Override anything via environment variables or a `.env` file for staging/prod.
"""

from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Core
    app_name: str = "SportsLive API"
    environment: str = "development"
    debug: bool = True

    # Security / JWT
    secret_key: str = "change-me-in-production-please-use-a-long-random-string"
    access_token_expire_minutes: int = 60 * 24  # 1 day
    algorithm: str = "HS256"

    # Database. Defaults to local SQLite so the app runs without Postgres.
    # In production set e.g. postgresql+psycopg2://user:pass@host:5432/sportslive
    database_url: str = "sqlite:///./sportslive.db"

    # Redis (optional in dev; used for caching + chat fan-out at scale)
    redis_url: str = "redis://localhost:6379/0"

    # CORS
    cors_origins: List[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    # Streaming
    # Base URL where HLS playlists (.m3u8) are served from (CDN or edge origin).
    hls_base_url: str = "http://localhost:8080/hls"
    # RTMP ingest endpoint shown to broadcasters / used to build stream keys.
    rtmp_ingest_url: str = "rtmp://localhost:1935/live"
    # A free public demo HLS stream used as a fallback so the player always works.
    demo_hls_url: str = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"

    # Seed admin (created on first boot if not present)
    seed_admin_email: str = "admin@sportslive.tv"
    seed_admin_password: str = "admin12345"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_origins(cls, value):
        if isinstance(value, str):
            return [o.strip() for o in value.split(",") if o.strip()]
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
