"""
Smoke test for the NovaLearn API.

It starts the real application with uvicorn on a temporary SQLite database and
exercises the main HTTP paths over real HTTP. Nothing is mocked, so a failure
here means a real path is broken.

Run from the backend directory:

    python -m unittest discover -s tests -v

By default the server runs with ``--lifespan off`` so the test finishes in a few
seconds (the recommender model takes ~30-50s to load). Set SMOKE_WITH_MODEL=1 to
run the full startup and include /recommendations:

    PowerShell:  $env:SMOKE_WITH_MODEL=1; python -m unittest discover -s tests -v
    bash:        SMOKE_WITH_MODEL=1 python -m unittest discover -s tests -v

The file uses only the standard library and ``requests``, and it is also
collected by pytest if you install it later.
"""
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

import requests

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

PORT = 8125
BASE_URL = f"http://127.0.0.1:{PORT}"
WITH_MODEL = os.environ.get("SMOKE_WITH_MODEL") == "1"

EXTERNAL_COURSE_ID = "COURSE-TEST-001"
INTERNAL_PLAYLIST = "Smoke Mathematics"


class SmokeTest(unittest.TestCase):
    """End-to-end checks against a throw-away instance of the API."""

    @classmethod
    def setUpClass(cls):
        cls.tmpdir = tempfile.TemporaryDirectory(
            prefix="novalearn-smoke-", ignore_cleanup_errors=True
        )
        db_path = Path(cls.tmpdir.name) / "smoke.db"
        # The settings object is created when `app.config` is imported, so the
        # environment has to be ready before the first application import.
        os.environ["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
        os.environ["GEMINI_API_KEY"] = ""

        cls._seed_database()
        cls._start_server()
        cls._wait_until_ready()

    @classmethod
    def tearDownClass(cls):
        server = getattr(cls, "server", None)
        if server and server.poll() is None:
            server.terminate()
            try:
                server.wait(timeout=20)
            except subprocess.TimeoutExpired:
                server.kill()
        log_file = getattr(cls, "log_file", None)
        if log_file:
            log_file.close()
        # The in-process SQLAlchemy engine still holds the SQLite file open on
        # Windows; disposing it lets TemporaryDirectory remove the folder.
        try:
            from app.database import engine

            engine.dispose()
        except Exception:  # noqa: BLE001 - cleanup must never fail the run
            pass
        cls.tmpdir.cleanup()

    # ------------------------------------------------------------------ setup
    @classmethod
    def _seed_database(cls):
        """Creates the schema and two courses, so list/search/interaction work."""
        from app import models
        from app.database import SessionLocal, engine

        models.Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            db.add(
                models.ExternalCourse(
                    item_id=EXTERNAL_COURSE_ID,
                    title="Python for Data Science",
                    description="Learn Python for data analysis.",
                    level="Beginner",
                    duration=5,
                    rating=4.5,
                    num_reviews=10,
                    adjusted_rating=4.6,
                    # The production dataset stores this column malformed;
                    # the API must still return a clean list.
                    skills="nlp', 'python', 'data'",
                    url="https://example.com/python",
                    provider="udemy",
                )
            )
            internal = models.InternalCourse(
                playlist_title=INTERNAL_PLAYLIST,
                playlist_url="https://example.com/playlist",
                video_title="Limits and continuity",
                video_url="https://example.com/video",
                channel_url="https://example.com/channel",
            )
            db.add(internal)
            db.commit()
            db.refresh(internal)
            cls.internal_course_id = internal.id
        finally:
            db.close()

    @classmethod
    def _start_server(cls):
        cls.log_file = open(Path(cls.tmpdir.name) / "uvicorn.log", "w", encoding="utf-8")

        command = [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(PORT),
            "--log-level",
            "warning",
        ]
        if not WITH_MODEL:
            # Skip startup so the model is not loaded; /recommendations then
            # answers 503, which is the documented behaviour.
            command += ["--lifespan", "off"]

        cls.server = subprocess.Popen(
            command,
            cwd=str(BACKEND_DIR),
            env={**os.environ},
            stdout=cls.log_file,
            stderr=subprocess.STDOUT,
        )

    @classmethod
    def _wait_until_ready(cls):
        deadline = time.time() + (240 if WITH_MODEL else 40)
        while time.time() < deadline:
            if cls.server.poll() is not None:
                raise RuntimeError(
                    "uvicorn exited during startup:\n" + cls._server_log()
                )
            try:
                response = _session().get(f"{BASE_URL}/health", timeout=2)
                if response.status_code == 200:
                    if not WITH_MODEL or response.json().get("model_loaded"):
                        return
            except requests.RequestException:
                pass
            time.sleep(0.5)

        raise RuntimeError("API did not become ready in time:\n" + cls._server_log())

    @classmethod
    def _server_log(cls):
        try:
            cls.log_file.flush()
            return (Path(cls.tmpdir.name) / "uvicorn.log").read_text(encoding="utf-8", errors="replace")[-4000:]
        except OSError:
            return "(log unavailable)"

    # ------------------------------------------------------------------ tests
    def test_01_health_reports_database(self):
        response = _session().get(f"{BASE_URL}/health", timeout=10)
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertTrue(body["database"])
        self.assertEqual(body["status"], "ok")

    def test_02_root_responds(self):
        response = _session().get(f"{BASE_URL}/", timeout=10)
        self.assertEqual(response.status_code, 200)
        self.assertIn("NovaLearn", response.json()["message"])

    def test_03_weak_password_is_rejected(self):
        response = _session().post(
            f"{BASE_URL}/auth/register",
            json={"email": "smoke@example.com", "password": "short", "full_name": "Smoke"},
            timeout=10,
        )
        self.assertEqual(response.status_code, 422, response.text)

    def test_04_register_and_login(self):
        register = _session().post(
            f"{BASE_URL}/auth/register",
            json={"email": "smoke@example.com", "password": "password123", "full_name": "Smoke"},
            timeout=10,
        )
        self.assertEqual(register.status_code, 200, register.text)

        login = _session().post(
            f"{BASE_URL}/auth/token",
            data={"username": "smoke@example.com", "password": "password123"},
            timeout=10,
        )
        self.assertEqual(login.status_code, 200, login.text)
        token = login.json().get("access_token")
        self.assertTrue(token)
        type(self).headers = {"Authorization": f"Bearer {token}"}

    def test_05_current_student(self):
        response = _session().get(f"{BASE_URL}/students/me", headers=self.headers, timeout=10)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["email"], "smoke@example.com")
        self.assertFalse(response.json()["has_completed_onboarding"])

    def test_06_profile_creation_completes_onboarding(self):
        response = _session().post(
            f"{BASE_URL}/students/me/profile",
            headers=self.headers,
            json={
                "learning_goals": "Data science",
                "technical_skills": ["Python"],
                "english_proficiency": 7,
            },
            timeout=10,
        )
        self.assertEqual(response.status_code, 200, response.text)

        me = _session().get(f"{BASE_URL}/students/me", headers=self.headers, timeout=10)
        self.assertTrue(me.json()["has_completed_onboarding"])

    def test_07_course_lists(self):
        external = _session().get(f"{BASE_URL}/courses/external", timeout=10)
        internal = _session().get(f"{BASE_URL}/courses/internal", timeout=10)
        self.assertEqual(external.status_code, 200)
        self.assertEqual(internal.status_code, 200)
        self.assertEqual(len(external.json()), 1)
        self.assertEqual(len(internal.json()), 1)

    def test_08_course_detail_and_missing_course(self):
        found = _session().get(f"{BASE_URL}/courses/{EXTERNAL_COURSE_ID}", timeout=10)
        self.assertEqual(found.status_code, 200, found.text)
        self.assertEqual(found.json()["item_id"], EXTERNAL_COURSE_ID)

        missing = _session().get(f"{BASE_URL}/courses/DOES-NOT-EXIST", timeout=10)
        self.assertEqual(missing.status_code, 404)

    def test_09_search_keeps_level_rating_and_skills(self):
        response = _session().get(
            f"{BASE_URL}/search/all", params={"query": "python"}, timeout=10
        )
        self.assertEqual(response.status_code, 200, response.text)
        results = response.json()
        self.assertTrue(results, "search returned no result for the seeded course")

        course = results[0]
        self.assertEqual(course["level"], "Beginner")
        self.assertEqual(course["rating"], 4.6)  # adjusted_rating is exposed as rating
        self.assertEqual(course["duration"], 5)
        # The malformed "nlp', 'python', 'data'" string must be parsed, not dropped.
        self.assertEqual(course["skills"], ["nlp", "python", "data"])

    def test_10_like_internal_course_by_string_id(self):
        """Regression: the frontend always sends ids as strings."""
        response = _session().post(
            f"{BASE_URL}/interactions/",
            headers=self.headers,
            json={"course_id": str(self.internal_course_id), "interaction_type": "like"},
            timeout=10,
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["course_type"], "internal")

    def test_11_interaction_on_unknown_course_returns_404(self):
        response = _session().post(
            f"{BASE_URL}/interactions/",
            headers=self.headers,
            json={"course_id": "DOES-NOT-EXIST", "interaction_type": "like"},
            timeout=10,
        )
        self.assertEqual(response.status_code, 404, response.text)

    def test_12_enrollment_and_progress(self):
        enrolled = _session().post(
            f"{BASE_URL}/enrollments/",
            headers=self.headers,
            json={"course_id": EXTERNAL_COURSE_ID, "course_type": "external"},
            timeout=10,
        )
        self.assertEqual(enrolled.status_code, 200, enrolled.text)

        progress = _session().get(
            f"{BASE_URL}/progress/playlists", headers=self.headers, timeout=10
        )
        self.assertEqual(progress.status_code, 200, progress.text)
        self.assertEqual(progress.json(), [])

    def test_13_protected_routes_require_a_token(self):
        response = _session().get(f"{BASE_URL}/students/me", timeout=10)
        self.assertEqual(response.status_code, 401)

    def test_14_recommendations_behaviour(self):
        response = _session().post(
            f"{BASE_URL}/recommendations/", headers=self.headers, json={"top_n": 3}, timeout=120
        )
        if WITH_MODEL:
            self.assertEqual(response.status_code, 200, response.text)
            self.assertIsInstance(response.json(), list)
        else:
            # No model in the fast run: the endpoint must fail cleanly, not 500.
            self.assertEqual(response.status_code, 503, response.text)


def _session():
    """requests session that ignores proxy environment variables."""
    session = requests.Session()
    session.trust_env = False
    return session


if __name__ == "__main__":
    unittest.main(verbosity=2)
