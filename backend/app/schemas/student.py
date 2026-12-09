
from pydantic import BaseModel, EmailStr, ConfigDict, field_validator
from typing import Optional
from datetime import date, datetime
import re

def validate_student_name(value: str) -> str:
    value = value.strip()

    if not value:
        raise ValueError("Full name is required.")

    if not any(char.isalpha() for char in value):
        raise ValueError("Full name must contain letters.")

    if any(
        not (char.isalpha() or char in " .'-")
        for char in value
    ):
        raise ValueError(
            "Full name can contain only letters, spaces, "
            "periods, hyphens and apostrophes. Numbers are not allowed."
        )

    if len(value) < 2:
        raise ValueError("Full name must contain at least 2 characters.")

    return " ".join(value.split())


class StudentCreate(BaseModel):
    full_name: str
    email: EmailStr
    mobile_number: str
    password: str
    gender: str
    date_of_birth: date
    whatsapp_number: Optional[str] = None
    college_name: str
    department: str
    year_of_study: str
    address: str
    course_name: str

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value):
        return validate_student_name(value)


class StudentUpdate(BaseModel):
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[date] = None
    whatsapp_number: Optional[str] = None
    college_name: Optional[str] = None
    department: Optional[str] = None
    year_of_study: Optional[str] = None
    address: Optional[str] = None
    course_name: Optional[str] = None

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value):
        if value is None:
            return value
        return validate_student_name(value)


class StudentResponse(BaseModel):
    student_id: int
    admission_number: str
    user_id: int
    full_name: str
    email: EmailStr
    mobile_number: Optional[str]
    gender: Optional[str]
    date_of_birth: Optional[date]
    whatsapp_number: Optional[str]
    college_name: Optional[str]
    department: Optional[str]
    year_of_study: Optional[str]
    address: Optional[str]
    course_name: Optional[str]
    registration_date: date
    registration_status: str
    student_photo: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class StudentStatusUpdate(BaseModel):
    registration_status: str


class StudentSelfUpdate(BaseModel):
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    whatsapp_number: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[date] = None
    college_name: Optional[str] = None
    department: Optional[str] = None
    year_of_study: Optional[str] = None
    address: Optional[str] = None

    @field_validator("full_name")
    @classmethod
    def validate_full_name_field(cls, value):
        if value is None:
            return value
        return validate_student_name(value)

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile_number(cls, value):
        if value is None:
            return value

        value = value.strip()

        if not re.fullmatch(r"\d{10}", value):
            raise ValueError("Mobile number must contain exactly 10 digits.")

        return value

    @field_validator("whatsapp_number")
    @classmethod
    def validate_whatsapp_number(cls, value):
        if value is None:
            return value

        value = value.strip()

        if value and not re.fullmatch(r"\d{10}", value):
            raise ValueError("WhatsApp number must contain exactly 10 digits.")

        return value or None
