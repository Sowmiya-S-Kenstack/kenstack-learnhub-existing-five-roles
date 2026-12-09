
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.role import Role
from app.schemas.user import (
    UserCreate,
    UserUpdate,
    UserStatusUpdate,
    UserResponse
)
from app.core.security import hash_password
from app.core.dependencies import require_roles, get_current_user

router = APIRouter(
    prefix="/api/users",
    tags=["User Management"]
)

STAFF_ROLES = [
    "ADMIN",
    "TRAINING_COORDINATOR",
    "TECHNICAL_TRAINER"
]

@router.get("/", response_model=list[UserResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN", "ADMIN")
    )
):

    return db.query(User).order_by(
        User.user_id.desc()
    ).all()

@router.post("/", response_model=UserResponse)
def create_user(
    data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN")
    )
):

    email = str(data.email).lower()

    if db.query(User).filter(
        User.email == email
    ).first():

        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    if data.mobile_number and db.query(User).filter(
        User.mobile_number == data.mobile_number
    ).first():

        raise HTTPException(
            status_code=400,
            detail="Mobile number already registered"
        )

    if len(data.password) < 8 or len(data.password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters and no more than 72 UTF-8 bytes"
        )

    if data.role_name not in STAFF_ROLES:
        raise HTTPException(
            status_code=400,
            detail="Invalid staff role"
        )

    role = db.query(Role).filter(
        Role.role_name == data.role_name
    ).first()

    if not role:
        raise HTTPException(
            status_code=404,
            detail="Role not found"
        )

    new_user = User(
        full_name=data.full_name.strip(),
        email=email,
        mobile_number=data.mobile_number,
        password_hash=hash_password(data.password),
        role_id=role.role_id,
        is_active=True
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user

@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN")
    )
):

    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if user.role.role_name in ["SUPER_ADMIN", "STUDENT"]:
        raise HTTPException(
            status_code=400,
            detail="This account cannot be modified through staff management"
        )

    updates = data.model_dump(exclude_unset=True)

    if "role_name" in updates:

        role_name = updates.pop("role_name")

        if role_name not in STAFF_ROLES:
            raise HTTPException(
                status_code=400,
                detail="Invalid staff role"
            )

        role = db.query(Role).filter(
            Role.role_name == role_name
        ).first()

        if not role:
            raise HTTPException(
                status_code=404,
                detail="Role not found"
            )

        user.role_id = role.role_id

    for field, value in updates.items():
        if value is not None:
            setattr(user, field, value)

    db.commit()
    db.refresh(user)

    return user

@router.patch("/{user_id}/status", response_model=UserResponse)
def update_user_status(
    user_id: int,
    data: UserStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN")
    )
):

    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if user.role.role_name == "SUPER_ADMIN":
        raise HTTPException(
            status_code=400,
            detail="Super Admin status cannot be changed here"
        )

    user.is_active = data.is_active

    db.commit()
    db.refresh(user)

    return user

@router.get("/me", response_model=UserResponse)
def my_account(
    current_user: User = Depends(get_current_user)
):

    return current_user