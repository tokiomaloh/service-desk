from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.database import get_db
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/users/login")

# IDs correspond to the existing role seed data.
ADMIN_ROLE_ID = 1
AGENT_ROLE_ID = 2
REQUESTER_ROLE_ID = 3


def get_current_active_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    username = decode_access_token(token)
    user = db.query(User).filter(User.username == username).first()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Пользователь не найден или заблокирован",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def require_roles(*role_ids: int):
    def role_checker(user: User = Depends(get_current_active_user)) -> User:
        if user.role_id not in role_ids:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Недостаточно прав")
        return user
    return role_checker


def ensure_ticket_access(ticket, user: User) -> None:
    if user.role_id in (ADMIN_ROLE_ID, AGENT_ROLE_ID):
        return
    if ticket.creator_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Заявка не найдена")
