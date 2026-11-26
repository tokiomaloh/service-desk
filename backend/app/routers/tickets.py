from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import (
    ADMIN_ROLE_ID,
    AGENT_ROLE_ID,
    ensure_ticket_access,
    get_current_active_user,
)
from app.models.comment import Comment
from app.models.ticket import Ticket
from app.models.user import User
from app.schemas.comment import CommentCreate, CommentResponse
from app.services import ticket_service

router = APIRouter(prefix="/api/tickets", tags=["Tickets"])


class TicketCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=1, max_length=10000)


class AssignTicket(BaseModel):
    assignee_id: int


class ChangeStatus(BaseModel):
    status_id: int


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_ticket(
    ticket_data: TicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    new_ticket = Ticket(
        title=ticket_data.title.strip(),
        description=ticket_data.description.strip(),
        creator_id=current_user.id,
        status_id=1,
    )
    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)
    return new_ticket


@router.get("/")
def get_tickets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(Ticket)
    if current_user.role_id not in (ADMIN_ROLE_ID, AGENT_ROLE_ID):
        query = query.filter(Ticket.creator_id == current_user.id)
    tickets = query.order_by(Ticket.created_at.desc()).all()
    return [
        {
            "id": t.id,
            "title": t.title,
            "description": t.description,
            "status_id": t.status_id,
            "creator_id": t.creator_id,
            "assignee_id": t.assignee_id,
            "created_at": t.created_at,
        }
        for t in tickets
    ]


@router.patch("/{ticket_id}/assign")
def assign_ticket(
    ticket_id: int,
    data: AssignTicket,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if current_user.role_id not in (ADMIN_ROLE_ID, AGENT_ROLE_ID):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    ticket = ticket_service.assign_ticket(db, ticket_id, data.assignee_id, current_user.id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Заявка или исполнитель не найдены")
    return ticket


@router.patch("/{ticket_id}/status")
def change_status(
    ticket_id: int,
    data: ChangeStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if ticket is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена")

    # Исполнитель/администратор управляет заявками; заявитель может подтвердить закрытие.
    if current_user.role_id in (ADMIN_ROLE_ID, AGENT_ROLE_ID):
        pass
    elif ticket.creator_id == current_user.id:
        target_status = db.query(__import__("app.models.status", fromlist=["Status"]).Status).filter_by(id=data.status_id).first()
        if target_status is None or target_status.name != "CLOSED":
            raise HTTPException(status_code=403, detail="Заявитель может только подтвердить закрытие заявки")
    else:
        raise HTTPException(status_code=403, detail="Недостаточно прав для изменения статуса")

    updated = ticket_service.change_status(db, ticket_id, data.status_id, current_user.id)
    if updated is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    return updated


@router.post("/{ticket_id}/comments", response_model=CommentResponse)
def add_comment(
    ticket_id: int,
    data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if ticket is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    ensure_ticket_access(ticket, current_user)

    new_comment = Comment(ticket_id=ticket_id, user_id=current_user.id, text=data.text.strip())
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    return new_comment


@router.get("/{ticket_id}/comments", response_model=list[CommentResponse])
def get_comments(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if ticket is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    ensure_ticket_access(ticket, current_user)
    return (
        db.query(Comment)
        .filter(Comment.ticket_id == ticket_id)
        .order_by(Comment.created_at)
        .all()
    )
