
from datetime import date, datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status
)
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.user import User
from app.models.student import Student
from app.models.course import Course
from app.models.course_enrollment import CourseEnrollment

from app.core.dependencies import (
    get_current_user,
    require_roles
)

from app.schemas.course_enrollment import (
    CourseEnrollmentCreate,
    CourseEnrollmentStatusUpdate,
    CourseEnrollmentResponse,
    CourseEnrollmentDetailResponse,
    CourseEnrollmentListResponse
)


router = APIRouter(
    prefix="/api/course-enrollments",
    tags=["Course Enrolment Management"]
)


# --------------------------------------------------
# Helper: Prepare detailed enrolment response
# --------------------------------------------------

def prepare_enrollment_details(enrollment, student, user, course):

    return {
        "enrollment_id": enrollment.enrollment_id,
        "student_id": enrollment.student_id,
        "course_id": enrollment.course_id,
        "enrollment_date": enrollment.enrollment_date,
        "enrollment_status": enrollment.enrollment_status,
        "approved_by": enrollment.approved_by,
        "approved_at": enrollment.approved_at,
        "created_at": enrollment.created_at,
        "updated_at": enrollment.updated_at,
        "student_name": user.full_name,
        "admission_number": student.admission_number,
        "course_name": course.course_name,
        "course_fee": float(course.course_fee),
        "course_mode": course.course_mode,
        "course_duration": course.course_duration
    }


# --------------------------------------------------
# 1. Student: Submit course enrolment request
# POST /api/course-enrollments/
# --------------------------------------------------

@router.post(
    "/",
    response_model=CourseEnrollmentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_course_enrollment(
    enrollment_data: CourseEnrollmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("STUDENT")
    )
):

    student = db.query(Student).filter(
        Student.user_id == current_user.user_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found."
        )

    if student.registration_status != "Approved":
        raise HTTPException(
            status_code=403,
            detail="Your student registration must be approved before enrolling in courses."
        )

    course = db.query(Course).filter(
        Course.course_id == enrollment_data.course_id
    ).first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found."
        )

    if course.course_status != "Active":
        raise HTTPException(
            status_code=400,
            detail="This course is currently unavailable."
        )

    existing = db.query(CourseEnrollment).filter(
        CourseEnrollment.student_id == student.student_id,
        CourseEnrollment.course_id == course.course_id
    ).first()

    if existing:

        if existing.enrollment_status == "Rejected":

            # Allow the student to apply again.
            existing.enrollment_status = "Pending"
            existing.enrollment_date = date.today()
            existing.approved_by = None
            existing.approved_at = None

            db.commit()
            db.refresh(existing)

            return existing

        raise HTTPException(
            status_code=409,
            detail="You have already submitted an enrolment request for this course."
        )

    new_enrollment = CourseEnrollment(
        student_id=student.student_id,
        course_id=course.course_id,
        enrollment_status="Pending"
    )

    try:
        db.add(new_enrollment)
        db.commit()
        db.refresh(new_enrollment)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="An enrolment request for this course already exists."
        )

    return new_enrollment


# --------------------------------------------------
# 2. Student: View own course enrolments
# GET /api/course-enrollments/my
# --------------------------------------------------

@router.get(
    "/my",
    response_model=list[CourseEnrollmentDetailResponse]
)
def get_my_enrollments(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("STUDENT")
    )
):

    student = db.query(Student).filter(
        Student.user_id == current_user.user_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found."
        )

    records = (
        db.query(CourseEnrollment, Student, User, Course)
        .join(
            Student,
            CourseEnrollment.student_id == Student.student_id
        )
        .join(
            User,
            Student.user_id == User.user_id
        )
        .join(
            Course,
            CourseEnrollment.course_id == Course.course_id
        )
        .filter(
            CourseEnrollment.student_id == student.student_id
        )
        .order_by(
            CourseEnrollment.created_at.desc()
        )
        .all()
    )

    return [
        prepare_enrollment_details(
            enrollment, student_record, user, course
        )
        for enrollment, student_record, user, course in records
    ]


# --------------------------------------------------
# 3. Admin / Coordinator: View all enrolments
# GET /api/course-enrollments/
# --------------------------------------------------

@router.get(
    "/",
    response_model=CourseEnrollmentListResponse
)
def get_all_enrollments(
    enrollment_status: str | None = Query(
        default=None,
        pattern="^(Pending|Approved|Rejected)$"
    ),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN", "ADMIN", "TRAINING_COORDINATOR")
    )
):

    query = (
        db.query(CourseEnrollment, Student, User, Course)
        .join(
            Student,
            CourseEnrollment.student_id == Student.student_id
        )
        .join(
            User,
            Student.user_id == User.user_id
        )
        .join(
            Course,
            CourseEnrollment.course_id == Course.course_id
        )
    )

    if enrollment_status:
        query = query.filter(
            CourseEnrollment.enrollment_status == enrollment_status
        )

    total = query.count()

    records = (
        query
        .order_by(CourseEnrollment.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    enrollments = [
        prepare_enrollment_details(
            enrollment, student, user, course
        )
        for enrollment, student, user, course in records
    ]

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "enrollments": enrollments
    }


# --------------------------------------------------
# 4. Admin / Coordinator: Approve or reject
# PATCH /api/course-enrollments/{enrollment_id}/status
# --------------------------------------------------

@router.patch(
    "/{enrollment_id}/status",
    response_model=CourseEnrollmentResponse
)
def update_enrollment_status(
    enrollment_id: int,
    status_data: CourseEnrollmentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN", "ADMIN", "TRAINING_COORDINATOR")
    )
):

    enrollment = db.query(CourseEnrollment).filter(
        CourseEnrollment.enrollment_id == enrollment_id
    ).first()

    if not enrollment:
        raise HTTPException(
            status_code=404,
            detail="Course enrolment not found."
        )

    if enrollment.enrollment_status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="Only pending enrolment requests can be reviewed."
        )

    enrollment.enrollment_status = status_data.enrollment_status

    if status_data.enrollment_status == "Approved":
        enrollment.approved_by = current_user.user_id
        enrollment.approved_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(enrollment)

    return enrollment


# --------------------------------------------------
# 5. Admin / Coordinator: View enrolment details
# GET /api/course-enrollments/{enrollment_id}
# --------------------------------------------------

@router.get(
    "/{enrollment_id}",
    response_model=CourseEnrollmentDetailResponse
)
def get_enrollment_details(
    enrollment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN", "ADMIN", "TRAINING_COORDINATOR")
    )
):

    record = (
        db.query(CourseEnrollment, Student, User, Course)
        .join(
            Student,
            CourseEnrollment.student_id == Student.student_id
        )
        .join(
            User,
            Student.user_id == User.user_id
        )
        .join(
            Course,
            CourseEnrollment.course_id == Course.course_id
        )
        .filter(
            CourseEnrollment.enrollment_id == enrollment_id
        )
        .first()
    )

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Course enrolment not found."
        )

    enrollment, student, user, course = record

    return prepare_enrollment_details(
        enrollment, student, user, course
    )
