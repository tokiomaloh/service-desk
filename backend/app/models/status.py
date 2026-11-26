from sqlalchemy import Column, Integer, String
from app.database import Base

class Status(Base):
    __tablename__ = "statuses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False) # NEW, IN_PROGRESS, PENDING, RESOLVED, CLOSED