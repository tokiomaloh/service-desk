from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.models.user import User
from app.schemas.user import UserCreate
from app.dependencies import REQUESTER_ROLE_ID


def create_user(db: Session, user_data: UserCreate):
    existing_user = db.query(User).filter(
        (User.username == user_data.username) | (User.email == user_data.email)
    ).first()
    if existing_user:
        return None

    new_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        role_id=REQUESTER_ROLE_ID,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user
