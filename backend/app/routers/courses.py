
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models.course import Course
from app.schemas.course import (
    CourseCreate,
    CourseUpdate,
    CourseStatusUpdate,
    CourseResponse
)
from app.models.user import User
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/api/courses",
    tags=["Course Management"]
)


# -------------------------------------------------
# ADD COURSE
# SUPER_ADMIN / ADMIN
# -------------------------------------------------

@router.post("/", response_model=CourseResponse)
def create_course(
    data: CourseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN", "ADMIN")
    )
):
    course = Course(
        course_name=data.course_name,
        course_category=data.course_category,
        course_description=data.course_description,
        course_duration=data.course_duration,
        course_fee=data.course_fee,
        course_mode=data.course_mode,
        course_level=data.course_level,
        course_syllabus=data.course_syllabus,
        course_status="Active"
    )

    db.add(course)
    db.commit()
    db.refresh(course)

    return course


# -------------------------------------------------
# VIEW ALL COURSES
# STAFF + STUDENT
# -------------------------------------------------

@router.get("/", response_model=list[CourseResponse])
def get_courses(
    search: str = Query(default=""),
    category: str = Query(default=""),
    mode: str = Query(default=""),
    level: str = Query(default=""),
    status: str = Query(default=""),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),

    db: Session = Depends(get_db),

    current_user: User = Depends(
        require_roles(
            "SUPER_ADMIN",
            "ADMIN",
            "TRAINING_COORDINATOR",
            "TECHNICAL_TRAINER",
            "STUDENT"
        )
    )
):
    query = db.query(Course)

    if search.strip():
        keyword = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Course.course_name.ilike(keyword),
                Course.course_category.ilike(keyword),
                Course.course_description.ilike(keyword)
            )
        )

    if category:
        query = query.filter(
            Course.course_category == category
        )

    if mode:
        query = query.filter(
            Course.course_mode == mode
        )

    if level:
        query = query.filter(
            Course.course_level == level
        )

    # Students and trainers should only see active courses.
    role_name = current_user.role.role_name if current_user.role else None

    if role_name in ["STUDENT", "TECHNICAL_TRAINER"]:
        query = query.filter(Course.course_status == "Active")
    elif status:
        query = query.filter(Course.course_status == status)

    return (
        query.order_by(Course.course_id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )


# -------------------------------------------------
# VIEW SINGLE COURSE
# ALL AUTHENTICATED ROLES
# -------------------------------------------------

@router.get("/{course_id}", response_model=CourseResponse)
def get_course(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(
            "SUPER_ADMIN",
            "ADMIN",
            "TRAINING_COORDINATOR",
            "TECHNICAL_TRAINER",
            "STUDENT"
        )
    )
):
    course = db.query(Course).filter(
        Course.course_id == course_id
    ).first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    role_name = current_user.role.role_name if current_user.role else None

    if role_name in ["STUDENT", "TECHNICAL_TRAINER"]:
        if course.course_status != "Active":
            raise HTTPException(
                status_code=404,
                detail="Course not found"
            )

    return course


# -------------------------------------------------
# UPDATE COURSE
# SUPER_ADMIN / ADMIN
# -------------------------------------------------

@router.put("/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: int,
    data: CourseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN", "ADMIN")
    )
):
    course = db.query(Course).filter(
        Course.course_id == course_id
    ).first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="Please provide at least one field to update"
        )

    for field, value in updates.items():
        setattr(course, field, value)

    db.commit()
    db.refresh(course)

    return course


# -------------------------------------------------
# ACTIVATE / DEACTIVATE COURSE
# SUPER_ADMIN / ADMIN
# -------------------------------------------------

@router.patch("/{course_id}/status", response_model=CourseResponse)
def update_course_status(
    course_id: int,
    data: CourseStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN", "ADMIN")
    )
):
    course = db.query(Course).filter(
        Course.course_id == course_id
    ).first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    course.course_status = data.course_status

    db.commit()
    db.refresh(course)

    return course
