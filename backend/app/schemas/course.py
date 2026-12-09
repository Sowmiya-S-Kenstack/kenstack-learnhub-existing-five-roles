
from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional
from decimal import Decimal


VALID_CATEGORIES = [
    "Full Stack",
    "AI",
    "Internship",
    "Programming",
    "Data Science",
    "Web Development",
    "Other"
]

VALID_MODES = ["Online", "Offline", "Hybrid"]

VALID_LEVELS = [
    "Beginner",
    "Intermediate",
    "Advanced"
]

VALID_STATUSES = ["Active", "Inactive"]


class CourseCreate(BaseModel):

    course_name: str = Field(min_length=2, max_length=150)

    course_category: str

    course_description: Optional[str] = None

    course_duration: int = Field(gt=0, le=3650)

    course_fee: Decimal = Field(ge=0, max_digits=10, decimal_places=2)

    course_mode: str

    course_level: str

    course_syllabus: Optional[str] = None

    @field_validator("course_name")
    @classmethod
    def validate_course_name(cls, value):
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Course name must contain at least 2 characters.")

        return value

    @field_validator("course_category")
    @classmethod
    def validate_category(cls, value):
        value = value.strip()

        if value not in VALID_CATEGORIES:
            raise ValueError("Invalid course category.")

        return value

    @field_validator("course_mode")
    @classmethod
    def validate_mode(cls, value):
        if value not in VALID_MODES:
            raise ValueError("Course mode must be Online, Offline or Hybrid.")

        return value

    @field_validator("course_level")
    @classmethod
    def validate_level(cls, value):
        if value not in VALID_LEVELS:
            raise ValueError("Invalid course level.")

        return value


class CourseUpdate(BaseModel):

    course_name: Optional[str] = Field(default=None, min_length=2, max_length=150)

    course_category: Optional[str] = None

    course_description: Optional[str] = None

    course_duration: Optional[int] = Field(default=None, gt=0, le=3650)

    course_fee: Optional[Decimal] = Field(
        default=None,
        ge=0,
        max_digits=10,
        decimal_places=2
    )

    course_mode: Optional[str] = None

    course_level: Optional[str] = None

    course_syllabus: Optional[str] = None

    @field_validator("course_name")
    @classmethod
    def validate_course_name(cls, value):
        if value is None:
            return value

        value = value.strip()

        if len(value) < 2:
            raise ValueError("Course name must contain at least 2 characters.")

        return value

    @field_validator("course_category")
    @classmethod
    def validate_category(cls, value):
        if value is None:
            return value

        if value.strip() not in VALID_CATEGORIES:
            raise ValueError("Invalid course category.")

        return value.strip()

    @field_validator("course_mode")
    @classmethod
    def validate_mode(cls, value):
        if value is None:
            return value

        if value not in VALID_MODES:
            raise ValueError("Course mode must be Online, Offline or Hybrid.")

        return value

    @field_validator("course_level")
    @classmethod
    def validate_level(cls, value):
        if value is None:
            return value

        if value not in VALID_LEVELS:
            raise ValueError("Invalid course level.")

        return value


class CourseStatusUpdate(BaseModel):

    course_status: str

    @field_validator("course_status")
    @classmethod
    def validate_status(cls, value):
        if value not in VALID_STATUSES:
            raise ValueError("Course status must be Active or Inactive.")

        return value


class CourseResponse(BaseModel):

    course_id: int
    course_name: str
    course_category: str
    course_description: Optional[str]
    course_duration: int
    course_fee: Decimal
    course_mode: str
    course_level: str
    course_syllabus: Optional[str]
    course_status: str

    model_config = ConfigDict(from_attributes=True)
