
from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    ForeignKey,
    DateTime,
    Text,
    func
)
from sqlalchemy.orm import relationship

from app.database import Base

class Student(Base):
    __tablename__ = "students"

    student_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    admission_number = Column(
        String(30),
        unique=True,
        nullable=False,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        unique=True,
        nullable=False
    )

    gender = Column(String(20))
    date_of_birth = Column(Date)

    whatsapp_number = Column(String(15))

    college_name = Column(String(200))
    department = Column(String(50))
    year_of_study = Column(String(20))

    address = Column(Text)

    course_name = Column(String(150))

    registration_date = Column(
        Date,
        nullable=False
    )

    registration_status = Column(
        String(30),
        default="Pending",
        nullable=False
    )

    student_photo = Column(String(500))

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    user = relationship("User", back_populates="student")
    documents = relationship(
        "StudentDocument",
        back_populates="student",
        cascade="all, delete-orphan"
    )