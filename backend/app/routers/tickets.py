from fastapi import APIRouter, Depends, HTTPException, Header, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models.ticket import Ticket
from app.core.security import get_current_user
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

# --- СОЗДАНИЕ ЗАЯВКИ ---
@router.post("/", status_code=201)
def create_ticket(
    ticket_data: TicketCreate, 
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme) # Используем схему
):
    username = get_current_user(token)
    new_ticket = Ticket(
        title=ticket_data.title,
        description=ticket_data.description,
        creator_id=1
    )
    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)
    return new_ticket

# --- ПОЛУЧЕНИЕ СПИСКА ЗАЯВОК ---
@router.get("/")
def get_tickets(
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme) # Используем схему
):
    username = get_current_user(token)
    tickets = db.query(Ticket).all()
    return [
        {
            "id": t.id,
            "title": t.title,
            "description": t.description,
            "status_id": t.status_id,
            "created_at": t.created_at
        } for t in tickets
    ]