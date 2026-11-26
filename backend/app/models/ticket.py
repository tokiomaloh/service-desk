from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base

class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    
    # Автор заявки (внешний ключ на Users)
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Исполнитель (внешний ключ на Users, может быть пустым, пока не назначен)
    assignee_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Справочники
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True) # Пока True, но по ТЗ должно быть обязательным
    status_id = Column(Integer, ForeignKey("statuses.id"), default=1) # По умолчанию NEW (id=1)
    priority_id = Column(Integer, ForeignKey("priorities.id"), nullable=True)
    
    # Даты
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Связи для удобного доступа к объектам
    creator = relationship("User", foreign_keys=[creator_id])
    assignee = relationship("User", foreign_keys=[assignee_id])
    category = relationship("Category")
    status = relationship("Status")
    priority = relationship("Priority")