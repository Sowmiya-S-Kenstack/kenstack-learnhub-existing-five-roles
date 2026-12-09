
from datetime import date, datetime
from typing import Optional, Literal

from pydantic import BaseModel, ConfigDict, Field


# Student submits a course enrolment request
class CourseEnrollmentCreate(BaseModel):
    course_id: int = Field(gt=0)


# Admin / Coordinator approves or rejects
class CourseEnrollmentStatusUpdate(BaseModel):
    enrollment_status: Literal["Approved", "Rejected"]


# Enrolment response
class CourseEnrollmentResponse(BaseModel):
    enrollment_id: int
    student_id: int
    course_id: int

    enrollment_date: date
    enrollment_status: str

    approved_by: Optional[int] = None
    approved_at: Optional[datetime] = None

    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# Detailed enrolment response with student and course information
class CourseEnrollmentDetailResponse(CourseEnrollmentResponse):
    student_name: Optional[str] = None
    admission_number: Optional[str] = None
    course_name: Optional[str] = None
    course_fee: Optional[float] = None
    course_mode: Optional[str] = None
    course_duration: Optional[int] = None


# Enrolment list response
class CourseEnrollmentListResponse(BaseModel):
    total: int
    page: int
    limit: int
    enrollments: list[CourseEnrollmentDetailResponse]
