from sqlalchemy.orm import Session

from app.models.ticket import Ticket
from app.models.ticket_history import TicketHistory
from app.models.user import User
from app.models.status import Status
from app.dependencies import ADMIN_ROLE_ID, AGENT_ROLE_ID


def assign_ticket(db: Session, ticket_id: int, assignee_id: int, current_user_id: int):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if ticket is None:
        return None

    assignee = db.query(User).filter(User.id == assignee_id, User.is_active.is_(True)).first()
    if assignee is None or assignee.role_id not in (ADMIN_ROLE_ID, AGENT_ROLE_ID):
        return None

    old_status = db.query(Status).filter(Status.id == ticket.status_id).first()
    ticket.assignee_id = assignee.id

    db.add(TicketHistory(
        ticket_id=ticket.id,
        user_id=current_user_id,
        old_status=old_status.name if old_status else None,
        new_status=old_status.name if old_status else "ASSIGNED",
    ))
    db.commit()
    db.refresh(ticket)
    return ticket


def change_status(db: Session, ticket_id: int, new_status_id: int, current_user_id: int):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if ticket is None:
        return None

    new_status = db.query(Status).filter(Status.id == new_status_id).first()
    if new_status is None:
        return None

    old_status = db.query(Status).filter(Status.id == ticket.status_id).first()
    ticket.status_id = new_status.id
    db.add(TicketHistory(
        ticket_id=ticket.id,
        user_id=current_user_id,
        old_status=old_status.name if old_status else None,
        new_status=new_status.name,
    ))
    db.commit()
    db.refresh(ticket)
    return ticket
