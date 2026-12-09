
from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional
from datetime import datetime

class UserCreate(BaseModel):

    full_name: str
    email: EmailStr
    mobile_number: Optional[str] = None

    password: str
    role_name: str

class UserUpdate(BaseModel):

    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    role_name: Optional[str] = None

class UserStatusUpdate(BaseModel):

    is_active: bool

class RoleResponse(BaseModel):

    role_id: int
    role_name: str
    description: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class UserResponse(BaseModel):

    user_id: int
    full_name: str
    email: EmailStr
    mobile_number: Optional[str] = None

    role: RoleResponse
    is_active: bool
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)