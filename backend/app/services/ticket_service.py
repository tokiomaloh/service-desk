from sqlalchemy.orm import Session
from app.models.ticket import Ticket
from app.models.ticket_history import TicketHistory
from app.models.user import User

def assign_ticket(db: Session, ticket_id: int, assignee_id: int, current_user_id: int):
    # Находим заявку
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        return None
    
    # Назначаем исполнителя
    ticket.assignee_id = assignee_id
    
    # Записываем в историю (пока просто как факт назначения)
    history = TicketHistory(
        ticket_id=ticket.id,
        user_id=current_user_id,
        old_status="NEW", # Упрощенно
        new_status="ASSIGNED" # Упрощенно
    )
    db.add(history)
    
    db.commit()
    db.refresh(ticket)
    return ticket

def change_status(db: Session, ticket_id: int, new_status_id: int, current_user_id: int):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        return None
    
    old_status_id = ticket.status_id
    ticket.status_id = new_status_id
    
    # Записываем в историю
    history = TicketHistory(
        ticket_id=ticket.id,
        user_id=current_user_id,
        old_status=str(old_status_id),
        new_status=str(new_status_id)
    )
    db.add(history)
    
    db.commit()
    db.refresh(ticket)
    return ticket