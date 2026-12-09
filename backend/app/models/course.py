
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Numeric,
    DateTime,
    func
)

from app.database import Base


class Course(Base):
    __tablename__ = "courses"

    # Automatically generated Course ID
    course_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # Course name
    course_name = Column(
        String(150),
        nullable=False
    )

    # Full Stack / AI / Internship etc.
    course_category = Column(
        String(100),
        nullable=False
    )

    # Detailed course information
    course_description = Column(Text)

    # Duration in days (30, 45, 60, etc.)
    course_duration = Column(
        Integer,
        nullable=False
    )

    # Course registration fee
    course_fee = Column(
        Numeric(10, 2),
        nullable=False,
        default=0.00
    )

    # Online / Offline / Hybrid
    course_mode = Column(
        String(20),
        nullable=False
    )

    # Beginner / Intermediate / Advanced
    course_level = Column(
        String(30),
        nullable=False
    )

    # Topics covered in the course
    course_syllabus = Column(Text)

    # Active / Inactive
    course_status = Column(
        String(20),
        default="Active",
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )
