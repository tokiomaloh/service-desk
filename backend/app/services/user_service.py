from sqlalchemy.orm import Session
from app.models.user import User
from app.schemas.user import UserCreate
from app.core.security import get_password_hash

def create_user(db: Session, user_data: UserCreate):
    # Проверяем, есть ли уже такой пользователь
    db_user = db.query(User).filter(User.username == user_data.username).first()
    if db_user:
        return None # Или можно выбросить исключение
    
    # Хешируем пароль
    hashed_password = get_password_hash(user_data.password)
    
    # Создаем нового пользователя
    new_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_password,
        role_id=3  # Пока ставим роль "Пользователь" (id=3) по умолчанию
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user