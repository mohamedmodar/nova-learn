import logging
import os
import sys
import time
import traceback

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from .config import settings
from .database import engine
from . import models
from .routers import (
    auth,
    students,
    courses,
    recommendations,
    interactions,
    enrollments,
    search,
    chatbot,
    progress,
)

logger = logging.getLogger("novalearn")

# Add the model directory to the Python path
# This is a simple way to make the model code importable
# A more robust solution might involve packaging the model as a library
MODEL_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "model"))
if MODEL_DIR not in sys.path:
    sys.path.append(MODEL_DIR)

app = FastAPI(
    title="NovaLearn API",
    description="API for the NovaLearn platform",
    version="0.1.0",
)

# We will store the recommendation function in the app's state
app.state.get_recommendations = None


def init_db(max_attempts: int = 15, delay_seconds: float = 2.0) -> bool:
    """
    Create the missing tables, retrying while the database is still starting.

    In Docker the API usually starts before PostgreSQL accepts connections;
    without a retry the process would exit and the container would restart
    forever.
    """
    for attempt in range(1, max_attempts + 1):
        try:
            models.Base.metadata.create_all(bind=engine)
            if attempt > 1:
                logger.info("Database became available on attempt %d/%d.", attempt, max_attempts)
            return True
        except Exception as exc:  # noqa: BLE001 - any driver error means "not ready yet"
            logger.warning(
                "Database not ready (attempt %d/%d): %s", attempt, max_attempts, exc
            )
            if attempt < max_attempts:
                time.sleep(delay_seconds)
    logger.error(
        "Could not initialize the database after %d attempts. "
        "Check DATABASE_URL and that PostgreSQL is running.",
        max_attempts,
    )
    return False


def load_model() -> None:
    """
    Attempt to load the recommendation model.

    A failure here is not fatal: the rest of the API (auth, courses, search,
    progress) keeps working and /recommendations returns 503.
    """
    logger.info("Attempting to load recommendation model...")
    try:
        from recommender_interface_advanced_v6 import get_recommendations

        app.state.get_recommendations = get_recommendations
        logger.info("Recommendation model loaded successfully.")
    except Exception as exc:  # noqa: BLE001
        logger.error("FATAL: failed to load the recommendation model: %s", exc)
        logger.error("Full traceback:\n%s", traceback.format_exc())


@app.on_event("startup")
def startup_event() -> None:
    init_db()
    load_model()


# Set up CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {"message": "Welcome to the NovaLearn API"}


@app.get("/health")
def health():
    """
    Operational health probe.

    200 with {"status": "ok"} while the database answers; 503 otherwise.
    "model_loaded" tells whether recommendations are available yet.
    """
    database_ok = True
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception as exc:  # noqa: BLE001
        database_ok = False
        logger.warning("Health check: database unreachable: %s", exc)

    payload = {
        "status": "ok" if database_ok else "degraded",
        "database": database_ok,
        "model_loaded": app.state.get_recommendations is not None,
    }
    if not database_ok:
        return JSONResponse(status_code=503, content=payload)
    return payload


# Include routers
app.include_router(auth.router)
app.include_router(students.router)
app.include_router(courses.router)
app.include_router(recommendations.router)
app.include_router(interactions.router)
app.include_router(enrollments.router)
app.include_router(search.router)
app.include_router(chatbot.router)
app.include_router(progress.router)
