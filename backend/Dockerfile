FROM python:3.12-slim

WORKDIR /app

# Install backend dependencies.
COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Keep the repository layout expected by Alembic's env.py.
COPY backend ./backend
COPY migrations ./migrations
COPY alembic.ini ./alembic.ini

ENV PYTHONPATH=/app/backend

EXPOSE 8000

# Apply database migrations before starting the API.
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
