# 1) Base Image: Python 3.10 on a lightweight Debian Linux
# TensorFlow 2.15 requires Python <= 3.11 and numpy < 2
FROM python:3.10-slim

# 2) Runtime environment settings
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    NLTK_DATA=/usr/local/share/nltk_data \
    HF_HOME=/app/.cache/huggingface

# 3) System library required by PyTorch and scikit-learn (OpenMP)
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 4) Install Python dependencies (layer cached unless requirements.txt changes)
COPY backend/requirements.txt /app/backend/requirements.txt

# Install CPU-only PyTorch first to avoid downloading huge NVIDIA CUDA packages
RUN pip install --upgrade pip \
    && pip install torch==2.7.0 --index-url https://download.pytorch.org/whl/cpu \
    && pip install -r /app/backend/requirements.txt

# 5) Pre-download NLTK stopwords and SBERT weights so startup works reliably
RUN python -c "import nltk; nltk.download('stopwords', download_dir='/usr/local/share/nltk_data')" \
    && python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

# 6) Copy application code and recommender model/data
COPY backend /app/backend
COPY model /app/model

# 7) Run as a non-root user for better container security
RUN adduser --disabled-password --gecos "" appuser \
    && chown -R appuser:appuser /app

USER appuser
WORKDIR /app/backend

EXPOSE 8000

# Give cold ML model startup enough time (start-period=120s) before failing healthchecks
HEALTHCHECK --interval=30s --timeout=10s --start-period=120s --retries=3 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=5)"]

# Single worker only: each worker loads a full copy of PyTorch/TF/SBERT into RAM
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
