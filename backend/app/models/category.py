from sqlalchemy import Column, Integer, String, Boolean
from app.database import Base

class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False) # Программное обеспечение, Оборудование и т.д.
    description = Column(String, nullable=True)
    is_active = Column(Boolean, default=True) # Для возможности скрыть категорию