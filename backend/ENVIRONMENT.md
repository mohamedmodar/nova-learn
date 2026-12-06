# Environment Variables

Copy `.env.example` to `.env` inside the `backend/` directory and fill in the values.

The loader resolves `.env` relative to the `backend/` package, so the API can be
started from any working directory (previously it only worked when `cd backend`).

## Required

| Variable | Example | Notes |
|---|---|---|
| `DATABASE_URL` | `postgresql://novalearn_user:change_me@localhost:5432/novalearn` | PostgreSQL is what `scripts/seed_data.py` expects (it uses `DROP ... CASCADE`). |
| `SECRET_KEY` | long random string | `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `ALGORITHM` | `HS256` | optional, defaults to `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | optional, defaults to `30` |

## Optional

| Variable | Default | Notes |
|---|---|---|
| `GEMINI_API_KEY` | empty | Leave empty to disable the chatbot: `/chatbot/chat` answers `503` and the rest of the API keeps working. |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Must be a model id your API key can access. |
| `ALLOWED_ORIGINS` | localhost:8080/5173/4173/3000 + `https://mohamedmodar.github.io` | Comma separated, **no wildcard** (credentials are enabled). |
| `AUTH_RATE_LIMIT_MAX_ATTEMPTS` | `10` | Failed auth attempts allowed per client within the window. |
| `AUTH_RATE_LIMIT_WINDOW_SECONDS` | `300` | Sliding window for the limit above. |

## Local run

```bash
# 1) PostgreSQL running and the database created
# 2) Python 3.10 or 3.11 (TensorFlow 2.15 does not support 3.12+)
pip install -r requirements.txt

# 3) Seed courses + demo students (DESTRUCTIVE: drops and recreates the tables)
cd backend
python scripts/seed_data.py

# 4) Start the API
uvicorn app.main:app --reload --port 8000
```

The first start loads the recommendation model, which takes tens of seconds
(see the README/Docker notes). `GET /health` reports when it is ready.

## Notes

- `.env` must never be committed; it is listed in both `.gitignore` files.
- Rotate the Gemini key and `SECRET_KEY` if they were ever shared or committed.
- The recommender keeps its artifacts (`model/models/*`, `model/data/*.csv`)
  out of git, so a fresh clone needs those files before recommendations work.
