from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.database import Base

class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    creator_id = Column(Integer, ForeignKey("users.id")) # ID автора
    status_id = Column(Integer, default=1) # Пока просто число (1 = Новая)
    created_at = Column(DateTime(timezone=True), server_default=func.now())