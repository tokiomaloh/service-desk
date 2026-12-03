from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, aliased

from app.database import get_db
from app.dependencies import (
    ADMIN_ROLE_ID,
    AGENT_ROLE_ID,
    ensure_ticket_access,
    get_current_active_user,
)
from app.models.category import Category
from app.models.comment import Comment
from app.models.priority import Priority
from app.models.ticket import Ticket
from app.models.ticket_history import TicketHistory
from app.models.status import Status
from app.models.user import User
from app.schemas.comment import CommentCreate, CommentResponse
from app.schemas.ticket_history import TicketHistoryResponse
from app.services import ticket_service

router = APIRouter(prefix="/api/tickets", tags=["Tickets"])


class TicketCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=1, max_length=10000)
    category_id: int = Field(gt=0)
    priority_id: int = Field(gt=0)


class AssignTicket(BaseModel):
    assignee_id: int


class ChangeStatus(BaseModel):
    status_id: int


@router.get("/reference-data")
def get_ticket_reference_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    categories = (
        db.query(Category)
        .filter(Category.is_active.is_(True))
        .order_by(Category.name)
        .all()
    )
    priorities = db.query(Priority).order_by(Priority.id).all()
    return {
        "categories": [{"id": item.id, "name": item.name, "description": item.description} for item in categories],
        "priorities": [{"id": item.id, "name": item.name} for item in priorities],
    }


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_ticket(
    ticket_data: TicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    category = (
        db.query(Category)
        .filter(Category.id == ticket_data.category_id, Category.is_active.is_(True))
        .first()
    )
    if category is None:
        raise HTTPException(status_code=400, detail="Выбрана несуществующая или неактивная категория")

    priority = db.query(Priority).filter(Priority.id == ticket_data.priority_id).first()
    if priority is None:
        raise HTTPException(status_code=400, detail="Выбран несуществующий приоритет")

    new_ticket = Ticket(
        title=ticket_data.title.strip(),
        description=ticket_data.description.strip(),
        creator_id=current_user.id,
        status_id=1,
        category_id=category.id,
        priority_id=priority.id,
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
            "id": ticket.id,
            "title": ticket.title,
            "description": ticket.description,
            "status_id": ticket.status_id,
            "creator_id": ticket.creator_id,
            "creator_username": ticket.creator.username if ticket.creator else None,
            "assignee_id": ticket.assignee_id,
            "assignee_username": ticket.assignee.username if ticket.assignee else None,
            "category_id": ticket.category_id,
            "category_name": ticket.category.name if ticket.category else None,
            "priority_id": ticket.priority_id,
            "priority_name": ticket.priority.name if ticket.priority else None,
            "created_at": ticket.created_at,
        }
        for ticket in tickets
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
        target_status = db.query(Status).filter(Status.id == data.status_id).first()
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
    return {
        "id": new_comment.id,
        "ticket_id": new_comment.ticket_id,
        "user_id": new_comment.user_id,
        "username": current_user.username,
        "text": new_comment.text,
        "created_at": new_comment.created_at,
    }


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
    rows = (
        db.query(Comment, User.username)
        .join(User, Comment.user_id == User.id)
        .filter(Comment.ticket_id == ticket_id)
        .order_by(Comment.created_at)
        .all()
    )
    return [
        {
            "id": comment.id,
            "ticket_id": comment.ticket_id,
            "user_id": comment.user_id,
            "username": username,
            "text": comment.text,
            "created_at": comment.created_at,
        }
        for comment, username in rows
    ]


@router.get("/{ticket_id}/history", response_model=list[TicketHistoryResponse])
def get_ticket_history(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()

    if ticket is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена")

    ensure_ticket_access(ticket, current_user)

    old_assignee = aliased(User)
    new_assignee = aliased(User)

    rows = (
        db.query(
            TicketHistory,
            User.username,
            old_assignee.username,
            new_assignee.username,
        )
        .join(User, TicketHistory.user_id == User.id)
        .outerjoin(old_assignee, TicketHistory.old_assignee_id == old_assignee.id)
        .outerjoin(new_assignee, TicketHistory.new_assignee_id == new_assignee.id)
        .filter(TicketHistory.ticket_id == ticket_id)
        .order_by(TicketHistory.changed_at.desc())
        .all()
    )

    return [
        {
            "id": history.id,
            "ticket_id": history.ticket_id,
            "user_id": history.user_id,
            "username": username,
            "event_type": history.event_type,
            "old_status": history.old_status,
            "new_status": history.new_status,
            "old_assignee_id": history.old_assignee_id,
            "old_assignee_username": old_username,
            "new_assignee_id": history.new_assignee_id,
            "new_assignee_username": new_username,
            "changed_at": history.changed_at,
        }
        for history, username, old_username, new_username in rows
    ]
