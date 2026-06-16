from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_ENV_FILE = Path(__file__).resolve().parents[1] / ".env"


class Settings(BaseSettings):
    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/hrms_portal"
    frontend_origins: str = "http://localhost:5173,http://localhost:3000"
    app_base_url: str = "http://localhost:8000"
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    company_email_domains: str = "company.com,hrms.com,acme.com"
    personal_email_domains: str = (
        "gmail.com,yahoo.com,outlook.com,hotmail.com,live.com,icloud.com,me.com,aol.com,proton.me,protonmail.com"
    )
    hr_email_domains: str = "employee.com"

    model_config = SettingsConfigDict(env_file=BACKEND_ENV_FILE, env_file_encoding="utf-8")

    def csv(self, value: str) -> list[str]:
        return [item.strip().lower().strip("@.") for item in value.split(",") if item.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
