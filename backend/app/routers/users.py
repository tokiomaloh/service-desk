from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_active_user, require_roles, ADMIN_ROLE_ID
from app.schemas.user import UserCreate, UserResponse, Token, UserRoleUpdate
from app.services import user_service
from app.core import security
from app.models.user import User
from app.models.role import Role

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(user_data: UserCreate, db: Session = Depends(get_db)):
    new_user = user_service.create_user(db, user_data)
    if new_user is None:
        raise HTTPException(status_code=400, detail="Пользователь с таким именем или email уже существует")
    return new_user


@router.post("/login", response_model=Token)
def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not user.is_active or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверное имя пользователя или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = security.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_active_user)):
    return current_user



@router.get("/assignees")
def get_assignees(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return active staff members available for ticket assignment."""
    if current_user.role_id not in (1, 2):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    users = (
        db.query(User)
        .filter(User.is_active.is_(True), User.role_id.in_((1, 2)))
        .order_by(User.username)
        .all()
    )
    return [
        {"id": user.id, "username": user.username, "role_id": user.role_id}
        for user in users
    ]

@router.get("/all", response_model=list[UserResponse])
def get_all_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(ADMIN_ROLE_ID)),
):
    return db.query(User).order_by(User.id).all()

@router.patch("/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int,
    role_data: UserRoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN_ROLE_ID)),
):
    """Change a user's role. Only an administrator may call this endpoint."""
    target_user = db.query(User).filter(User.id == user_id).first()
    if target_user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Пользователь не найден")

    role = db.query(Role).filter(Role.id == role_data.role_id).first()
    if role is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Указанная роль не существует")

    # Prevent an administrator from accidentally removing their own admin access.
    if target_user.id == current_user.id and role_data.role_id != ADMIN_ROLE_ID:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Нельзя изменить собственную роль администратора",
        )

    # Keep at least one administrator in the system.
    if target_user.role_id == ADMIN_ROLE_ID and role_data.role_id != ADMIN_ROLE_ID:
        other_admin_exists = db.query(User).filter(
            User.role_id == ADMIN_ROLE_ID,
            User.id != target_user.id,
            User.is_active.is_(True),
        ).first()
        if other_admin_exists is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Нельзя снять роль у последнего активного администратора",
            )

    target_user.role_id = role_data.role_id
    db.commit()
    db.refresh(target_user)
    return target_user

