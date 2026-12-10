from fastapi import FastAPI
# Импортируем все модели, чтобы SQLAlchemy видел связи
from app.models import role, user, ticket, category, status, priority, comment, ticket_history, notification
from fastapi.middleware.cors import CORSMiddleware  # <-- Добавили импорт
from app.routers import users, tickets, assistant

app = FastAPI(
    title="Service Desk API",
    description="API для системы управления заявками",
    version="1.0.0"
)

# --- НАСТРОЙКА CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], # Разрешаем фронтенду
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# ----------------------

app.include_router(users.router)
app.include_router(tickets.router)
app.include_router(assistant.router)

@app.get("/")
def read_root():
    return {"message": "Добро пожаловать в Service Desk API!"}