from sqlalchemy import Column, Integer, String
from app.database import Base

class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False) # Администратор, Исполнитель, Пользователь
    permissions = Column(String, nullable=True) # Пока просто строка, потом можно сделать JSON