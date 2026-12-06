from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# The .env file lives next to the backend package, so settings no longer
# depend on the process working directory (uvicorn/docker can start anywhere).
BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # Optional on purpose: without a key the chatbot answers 503 instead of
    # crashing the whole application at import time.
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.0-flash"

    # Comma separated list of allowed browser origins (no wildcard: credentials
    # are enabled, so "*" is both unsafe and ignored by browsers).
    ALLOWED_ORIGINS: str = (
        "http://localhost:8080,http://127.0.0.1:8080,"
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:4173,http://127.0.0.1:4173,"
        "http://localhost:3000,http://127.0.0.1:3000,"
        # Deployed frontend (GitHub Pages user site)
        "https://mohamedmodar.github.io"
    )

    # Brute-force protection for /auth/token and /auth/register
    AUTH_RATE_LIMIT_MAX_ATTEMPTS: int = 10
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = 300

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]


settings = Settings()
