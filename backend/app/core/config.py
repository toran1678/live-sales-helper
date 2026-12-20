from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "live-sales-helper-api"
    app_env: str = "development"
    frontend_origin: str = "http://localhost:3000"

    admin_emails: str = ""
    database_url: str = "sqlite:///./live_sales.db"

    session_secret: str = "dev-session-secret-change-me"
    encryption_key: str = ""

    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/api/auth/google/callback"

    youtube_api_key: str = ""
    gemini_api_key: str = ""

    print_agent_token: str = "dev-print-agent-token"

    @property
    def admin_email_set(self) -> set[str]:
        return {
            email.strip().lower()
            for email in self.admin_emails.split(",")
            if email.strip()
        }

    def is_admin_email(self, email: str) -> bool:
        return email.strip().lower() in self.admin_email_set


@lru_cache
def get_settings() -> Settings:
    return Settings()

