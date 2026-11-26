from sqlalchemy import Column, Integer, String, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    
    # Внешний ключ на таблицу Roles
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False, default=3) 
    
    # Связь (relationship) для удобного доступа к объекту роли (например, user.role.name)
    role = relationship("Role")