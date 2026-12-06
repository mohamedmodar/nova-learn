# NovaLearn — Personalized Learning Platform

NovaLearn is an AI-powered learning platform designed to help learners discover relevant courses and build personalized learning paths based on their goals, skills, preferences, and learning activity.

The platform combines a full-stack web application with multiple recommendation approaches and an AI-powered learning assistant to provide a more personalized learning experience.

## Overview

Finding the right learning resources can be difficult when learners have different backgrounds, skill levels, and goals.

NovaLearn addresses this problem by combining learner profiles, course information, and user interactions to generate personalized course recommendations.

The platform also provides course discovery, enrollment tracking, learning progress management, and an AI assistant to support learners throughout their journey.

## Key Features

### Personalized Course Recommendations
- Multiple recommendation approaches: TF-IDF, SBERT, Two-Tower, and Hybrid.
- Recommendations informed by learner profiles, technical skills, learning goals, and interaction history.
- Support for different course preferences and recommendation strategies.

### Learning Management
- Browse internal and external learning resources.
- Search and explore available courses.
- Enroll in courses and track learning progress.
- Manage learner profiles and learning preferences.

### AI Learning Assistant
- Gemini-powered conversational assistant.
- Learning path suggestions.
- Study plan generation.
- Context-aware responses based on learner information.

### Authentication
- User registration and login.
- JWT-based authentication.
- Password hashing.
- Protected API endpoints.
- Rate limiting on the authentication endpoints.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui, Radix UI |
| Backend | Python, FastAPI |
| Database | PostgreSQL, SQLAlchemy |
| Recommendation System | Python, Pandas, NumPy, Scikit-learn |
| NLP & Embeddings | TF-IDF, Sentence-BERT |
| Deep Learning | PyTorch, TensorFlow |
| Authentication | JWT, Passlib, bcrypt |
| AI Assistant | Google Gemini API |
| Packaging | Docker, Docker Compose, Nginx |

## System Architecture

NovaLearn consists of three main components:

```text
                  ┌─────────────────────────┐
                  │      React Frontend     │
                  │       TypeScript        │
                  └────────────┬────────────┘
                               │
                         HTTP / REST API
                               │
                  ┌────────────▼────────────┐
                  │      FastAPI Backend    │
                  │                         │
                  │  Authentication         │
                  │  Course Management      │
                  │  User Interactions      │
                  │  Recommendations        │
                  │  Learning Progress      │
                  │  AI Chatbot             │
                  └───────┬─────────┬───────┘
                          │         │
                ┌─────────▼───┐ ┌───▼────────────────┐
                │ PostgreSQL  │ │ Recommendation     │
                │ Database    │ │ Engine             │
                └─────────────┘ │ TF-IDF / SBERT     │
                                │ Two-Tower / Hybrid  │
                                └────────────────────┘
```

### Recommendation Approaches

The recommendation engine combines several approaches:

| Model | Description |
|---|---|
| TF-IDF | Content-based recommendations using textual features. |
| SBERT | Semantic similarity using sentence embeddings. |
| Two-Tower | Neural recommendation approach using learner and course representations. |
| Hybrid | Combines recommendation strategies to improve personalization. |

The backend uses learner information and interaction history to construct recommendation inputs and retrieve matching courses.

## Project Structure

```text
nova-learn/
│
├── backend/
│   ├── app/
│   │   ├── routers/          # auth, students, courses, recommendations,
│   │   │                     # interactions, enrollments, search, progress, chatbot
│   │   ├── config.py         # settings loaded from backend/.env
│   │   ├── crud.py
│   │   ├── database.py
│   │   ├── dependencies.py
│   │   ├── main.py           # FastAPI app, startup and /health
│   │   ├── models.py
│   │   ├── rate_limit.py
│   │   ├── schemas.py
│   │   └── security.py
│   ├── scripts/
│   │   └── seed_data.py      # loads courses into the database (destructive)
│   ├── tests/
│   │   └── test_smoke.py
│   ├── .env.example
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── requirements-dev.txt
│   └── ENVIRONMENT.md
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── hooks/
│   │   ├── lib/api.ts        # API base URL (VITE_API_URL)
│   │   └── pages/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── package-lock.json
│
├── model/
│   ├── data/                 # course datasets (not tracked in git)
│   ├── models/               # trained artifacts (not tracked in git)
│   ├── adapted_two_tower_model.py
│   ├── recommender_interface_advanced_v6.py
│   └── ...
│
├── docker-compose.yml
├── .dockerignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following:

- Python 3.10 or 3.11 — the recommender pins TensorFlow 2.15, which does not support 3.12+
- PostgreSQL 14+
- Node.js 18+ and npm
- Git

Optional, for the containerized setup:

- Docker Desktop (or Docker Engine) with Docker Compose v2

You will also need a Google Gemini API key to use the AI assistant. It is optional: without a key the chatbot endpoints return `503` and the rest of the platform keeps working.

### Option A — Docker (recommended quick start)

The repository ships a Docker Compose setup with three services: PostgreSQL, the FastAPI backend, and the React frontend served by Nginx.

```bash
# 1) Build and start the whole stack
docker compose up --build

# 2) Load the course data (run once — DESTRUCTIVE: drops and recreates tables)
docker compose exec backend python scripts/seed_data.py
```

Then open:

| Service | URL |
|---|---|
| Frontend | http://localhost:8080 |
| API documentation | http://localhost:8000/docs |
| Health check | http://localhost:8000/health |

Notes:

- The first build downloads PyTorch (CPU), TensorFlow, the Sentence-BERT model and NLTK data. It needs several GB of free disk and a working internet connection.
- The backend loads the recommendation model at startup (~50 seconds cold). The container healthcheck allows a 120-second start period.
- Keep a single backend worker: every additional worker loads a full copy of the model into memory.
- Values are configurable through a root `.env` file or environment variables: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `SECRET_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `ALLOWED_ORIGINS`, `VITE_API_URL`.
- `docker compose down` stops the stack. Add `-v` to also delete the database volume.
- Without the seed step the database is empty: course lists, search and recommendations return no results.
- The values in `docker-compose.yml` are development defaults. Set a real `SECRET_KEY` and database password before exposing the stack to anyone else.

### Option B — Manual setup

#### 1. Clone the repository

```bash
git clone https://github.com/mohamedmodar/nova-learn.git
cd nova-learn
```

#### 2. Backend setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv .venv
```

Windows:

```bash
.venv\Scripts\activate
```

Linux / macOS:

```bash
source .venv/bin/activate
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

#### 3. Environment configuration

Create a `.env` file inside the `backend/` directory. A ready template is available in `backend/.env.example`.

```env
DATABASE_URL=postgresql://username:password@localhost:5432/novalearn

SECRET_KEY=replace_with_a_strong_random_secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Optional: leave empty to disable the AI assistant
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash

# Browser origins allowed to call the API (comma separated, no wildcard)
ALLOWED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080,https://mohamedmodar.github.io

# Brute-force protection for /auth/token and /auth/register
AUTH_RATE_LIMIT_MAX_ATTEMPTS=10
AUTH_RATE_LIMIT_WINDOW_SECONDS=300
```

Replace the database credentials and API key with your own values, then create the PostgreSQL database before starting the backend.

> The file is read relative to the `backend/` package, so the API can be started from any working directory.

**Security:** Never commit your `.env` file or expose your API keys and secret values. Rotate any key that was ever shared or committed.

#### 4. Recommendation model assets

The recommendation engine requires its trained model artifacts and course dataset.

The current implementation expects resources including:

- `model/models/tfidf_vectorizer.pkl`
- `model/models/tfidf_matrix.pkl`
- `model/models/course_sbert_embeddings.pkl`
- `model/models/two_tower_content_based.weights.h5`
- `model/data/final(final).csv`
- `model/data/final_combined_youtube_data.csv`

Make sure these files are available in their expected locations before using the recommendation endpoints. They are intentionally not tracked in git because of their size.

Large model artifacts and datasets should be distributed separately when necessary, with clear download and setup instructions.

#### 5. Load the course data

The database starts empty. From the `backend/` directory:

```bash
python scripts/seed_data.py
```

> This script **drops and recreates the tables** before inserting the courses and demo students. Never run it against a database whose data you want to keep.

#### 6. Run the backend

From the `backend/` directory:

```bash
uvicorn app.main:app --reload
```

The API will be available at:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

Health check:

```text
http://127.0.0.1:8000/health
```

The first start loads the recommendation model and can take tens of seconds. `/health` reports when the model is ready.

#### 7. Frontend setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Vite serves the application on `http://localhost:8080`.

The API base URL defaults to `http://localhost:8000` and can be overridden at build time:

```bash
VITE_API_URL=https://api.example.com npm run build
```

For local development, create `frontend/.env.local` instead:

```env
VITE_API_URL=http://localhost:8000
```

If you change the frontend origin, add it to `ALLOWED_ORIGINS` on the backend, otherwise the browser blocks the requests.

## API Overview

The backend exposes RESTful endpoints organized into several routers:

| Area | Responsibility |
|---|---|
| `/auth` | Registration and authentication |
| `/students` | Student profiles and learner information |
| `/courses` | Internal and external course resources |
| `/recommendations` | Personalized course recommendations |
| `/interactions` | Learner interactions and preferences |
| `/enrollments` | Course enrollment management |
| `/progress` | Learning progress tracking |
| `/search` | Course discovery and search |
| `/chatbot` | AI-powered learning assistant |
| `/health` | Operational probe (database and model readiness) |

For detailed request and response schemas, run the backend and visit `/docs`.

## Tests

The repository includes a smoke test suite (`backend/tests/test_smoke.py`) that verifies the main API paths against a real running instance: authentication, student profile and onboarding, course listing and details, search, course interactions, enrollments, progress, authorization guards, and the behaviour of `/recommendations` when the recommendation model is not loaded.

Run it from the `backend/` directory:

```bash
python -m unittest discover -s tests -v
```

The default run skips the recommender startup and finishes in a few seconds. To also load the model and exercise `/recommendations` end to end (about a minute on the first run), set `SMOKE_WITH_MODEL=1`:

```bash
SMOKE_WITH_MODEL=1 python -m unittest discover -s tests -v
```

On Windows PowerShell:

```powershell
$env:SMOKE_WITH_MODEL=1; python -m unittest discover -s tests -v
```

The tests require the backend dependencies plus `requests`, and each run creates and deletes its own temporary SQLite database — no PostgreSQL server is needed.

## Deployment (frontend only)

The React frontend is published to GitHub Pages as a static site:

**https://mohamedmodar.github.io/nova-learn/**

The repository is named `nova-learn`, so Pages serves it as a project site under `/nova-learn/`. The API is **not** deployed: the published site expects the backend on the visitor's machine at `http://localhost:8000`.

How it works:

- `.github/workflows/deploy-pages.yml` builds `frontend/` and publishes the result on every push to `main` that touches `frontend/**`.
- The Vite `base` path is derived from the repository name: `/` for a user site (`<owner>.github.io`) and `/<repo>/` for a project site. Renaming the repository later keeps the build correct.
- `VITE_API_URL` is baked into the bundle at build time and defaults to `http://localhost:8000`. Override it with a repository variable of the same name (Settings → Secrets and variables → Actions → Variables).
- `index.html` is copied to `404.html` so client-side routes such as `/courses` or `/profile` also work on a hard refresh.

One-time setup on GitHub:

1. Settings → Pages → Source: **GitHub Actions**.
2. The repository must be public for free GitHub Pages.
3. Push to `main` with a change under `frontend/**`, or run the workflow manually from the Actions tab.

Visitors who want the full experience run the backend locally; the deployed page then calls their own `http://localhost:8000`. The origin `https://mohamedmodar.github.io` is already included in the backend's default `ALLOWED_ORIGINS` (CORS ignores the path, so it covers `/nova-learn/` too).

> Browsers treat `http://localhost` as a secure origin, so the HTTPS page can call it in Chrome and Firefox. Safari may block this mixed content; point `VITE_API_URL` at an HTTPS API if that matters.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `ValidationError` about `DATABASE_URL` or `SECRET_KEY` on startup | `backend/.env` is missing or incomplete |
| Database connection errors | PostgreSQL is not running, or `DATABASE_URL` points to the wrong host |
| Empty course lists or search results | The seed script has not been run |
| `/recommendations` returns `503` | The model is still loading or the model artifacts are missing — check `/health` |
| Chatbot returns `503` | `GEMINI_API_KEY` is empty or invalid |
| Browser blocks requests (CORS) | The frontend origin is missing from `ALLOWED_ORIGINS` |
| `429 Too Many Attempts` on login | More than 10 attempts (successful or not) in 5 minutes from the same IP |
| Slow first request to `/recommendations` | Expected: the model loads at startup |

## Current Development Status

NovaLearn is an ongoing project. The core application structure, major platform features, automated smoke tests, and a Docker Compose setup have been implemented.

Planned improvements include:

- Automated frontend tests (the backend smoke suite already exists).
- Database schema migrations and version management.
- Improving API validation, security, and error handling.
- CI/CD automation and deployment.
- Improving recommendation model integration and evaluation.

## Future Directions

- More advanced learner behavior modeling.
- Improved cold-start recommendation strategies.
- Recommendation explainability.
- Learning analytics and progress insights.
- Scalable model serving and background processing.

## License

This project currently includes a license file in the model directory. Repository-wide licensing and attribution should be clarified before distributing the complete platform.

---

**NovaLearn** — Making learning more personalized, structured, and accessible.
