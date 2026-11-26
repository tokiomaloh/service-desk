from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base

class TicketHistory(Base):
    __tablename__ = "ticket_history"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, ForeignKey("tickets.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    old_status = Column(String, nullable=True) # Например, "NEW"
    new_status = Column(String, nullable=False) # Например, "IN_PROGRESS"
    changed_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")