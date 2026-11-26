from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models.ticket import Ticket
from app.models.user import User
from app.core.security import get_current_user
from app.services import ticket_service # <-- Импортируем сервис
from pydantic import BaseModel

router = APIRouter(prefix="/api/tickets", tags=["Tickets"])

# Эта схема будет искать токен в заголовке Authorization: Bearer <токен>
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/users/login")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class TicketCreate(BaseModel):
    title: str
    description: str

class AssignTicket(BaseModel):
    assignee_id: int

class ChangeStatus(BaseModel):
    status_id: int

# --- СОЗДАНИЕ ЗАЯВКИ ---
@router.post("/", status_code=201)
def create_ticket(
    ticket_data: TicketCreate, 
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme)
):
    username = get_current_user(token)
    
    # Находим пользователя в базе по имени, чтобы взять его ID
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    new_ticket = Ticket(
        title=ticket_data.title,
        description=ticket_data.description,
        creator_id=user.id, # <-- Берем ID реального пользователя
        status_id=1 # <-- По умолчанию NEW
    )
    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)
    return new_ticket

# --- ПОЛУЧЕНИЕ СПИСКА ЗАЯВОК ---
@router.get("/")
def get_tickets(
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme)
):
    username = get_current_user(token)
    tickets = db.query(Ticket).all()
    return [
        {
            "id": t.id,
            "title": t.title,
            "description": t.description,
            "status_id": t.status_id,
            "creator_id": t.creator_id,
            "assignee_id": t.assignee_id,
            "created_at": t.created_at
        } for t in tickets
    ]

# --- НАЗНАЧЕНИЕ ИСПОЛНИТЕЛЯ ---
@router.patch("/{ticket_id}/assign")
def assign_ticket(
    ticket_id: int,
    data: AssignTicket,
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme)
):
    username = get_current_user(token)
    user = db.query(User).filter(User.username == username).first()
    
    # Только администратор (role_id=1) или специалист (role_id=2) могут назначать
    if user.role_id not in [1, 2]:
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    ticket = ticket_service.assign_ticket(db, ticket_id, data.assignee_id, user.id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    return ticket

# --- ИЗМЕНЕНИЕ СТАТУСА ---
@router.patch("/{ticket_id}/status")
def change_status(
    ticket_id: int,
    data: ChangeStatus,
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme)
):
    username = get_current_user(token)
    user = db.query(User).filter(User.username == username).first()
    
    ticket = ticket_service.change_status(db, ticket_id, data.status_id, user.id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    return ticket

from app.models.comment import Comment
from app.schemas.comment import CommentCreate, CommentResponse

# --- ДОБАВЛЕНИЕ КОММЕНТАРИЯ ---
@router.post("/{ticket_id}/comments", response_model=CommentResponse)
def add_comment(
    ticket_id: int,
    data: CommentCreate,
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme)
):
    username = get_current_user(token)
    user = db.query(User).filter(User.username == username).first()
    
    # Проверяем, существует ли заявка
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    
    new_comment = Comment(
        ticket_id=ticket_id,
        user_id=user.id,
        text=data.text
    )
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    return new_comment

# --- ПОЛУЧЕНИЕ КОММЕНТАРИЕВ ---
@router.get("/{ticket_id}/comments", response_model=list[CommentResponse])
def get_comments(
    ticket_id: int,
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme)
):
    # Проверяем, существует ли заявка
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    
    # Получаем комментарии, отсортированные по дате создания (хронологический порядок)
    comments = db.query(Comment).filter(Comment.ticket_id == ticket_id).order_by(Comment.created_at).all()
    return comments