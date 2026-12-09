
from datetime import date
import re

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.role import Role
from app.models.student import Student
from app.schemas.student import (
    StudentCreate,
    StudentUpdate,
    StudentResponse,
    StudentStatusUpdate,
    StudentSelfUpdate
)
from app.core.security import hash_password
from app.core.dependencies import require_roles, get_current_user

from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile, File, Form
from fastapi.responses import FileResponse

from app.models.student_document import StudentDocument

from app.models.course import Course
from app.models.course_enrollment import CourseEnrollment

router = APIRouter(
    prefix="/api/students",
    tags=["Student Registration"]
)

# File storage configuration
BASE_DIR = Path(__file__).resolve().parents[2]

UPLOAD_ROOT = BASE_DIR / "uploads"

PHOTO_DIR = UPLOAD_ROOT / "student_photos"

DOCUMENT_DIR = UPLOAD_ROOT / "student_documents"

PHOTO_DIR.mkdir(parents=True, exist_ok=True)
DOCUMENT_DIR.mkdir(parents=True, exist_ok=True)

MAX_PHOTO_SIZE = 5 * 1024 * 1024       # 5 MB
MAX_DOCUMENT_SIZE = 10 * 1024 * 1024  # 10 MB

def check_student_file_access(student, current_user):

    role_name = (
        current_user.role.role_name
        if current_user.role
        else None
    )

    allowed_staff = [
        "SUPER_ADMIN",
        "ADMIN",
        "TRAINING_COORDINATOR"
    ]

    if role_name in allowed_staff:
        return

    if (
        role_name == "STUDENT"
        and student.user_id == current_user.user_id
    ):
        return

    raise HTTPException(
        status_code=403,
        detail="You are not authorized to access this student"
    )


def validate_uploaded_file(file_bytes, extension, allowed_types):

    if extension not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format"
        )

    valid_signature = False

    if extension in [".jpg", ".jpeg"]:
        valid_signature = file_bytes.startswith(b"\xff\xd8\xff")

    elif extension == ".png":
        valid_signature = file_bytes.startswith(
            b"\x89PNG\r\n\x1a\n"
        )

    elif extension == ".pdf":
        valid_signature = file_bytes.startswith(b"%PDF-")

    if not valid_signature:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid file of the selected type"
        )


def get_stored_file(directory, filename):

    if not filename:
        raise HTTPException(
            status_code=404,
            detail="File not found"
        )

    # Only accept the stored filename, not a user-supplied path
    safe_name = Path(filename).name

    file_path = directory / safe_name

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="File not found"
        )

    return file_path

def generate_admission_number(student_id: int):
    return f"KSSTU-{date.today().year}-{student_id:04d}"

@router.post("/register", response_model=StudentResponse)
def register_student(
    data: StudentCreate,
    db: Session = Depends(get_db)
):

    email = str(data.email).lower()
    mobile = data.mobile_number.strip()

    if not re.fullmatch(r"\d{10}", mobile):
        raise HTTPException(
            status_code=400,
            detail="Mobile number must contain exactly 10 digits"
        )

    if data.password != data.password.strip():
        raise HTTPException(
            status_code=400,
            detail="Password must not start or end with spaces"
        )

    if len(data.password) < 8 or len(data.password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters and no more than 72 UTF-8 bytes"
        )

    if data.date_of_birth >= date.today():
        raise HTTPException(
            status_code=400,
            detail="Date of birth must be in the past"
        )

    if db.query(User).filter(User.email == email).first():
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    if db.query(User).filter(User.mobile_number == mobile).first():
        raise HTTPException(
            status_code=400,
            detail="Mobile number already registered"
        )

    if data.whatsapp_number and not re.fullmatch(
        r"\d{10}", data.whatsapp_number
    ):
        raise HTTPException(
            status_code=400,
            detail="WhatsApp number must contain exactly 10 digits"
        )

    student_role = db.query(Role).filter(
        Role.role_name == "STUDENT"
    ).first()

    if not student_role:
        raise HTTPException(
            status_code=500,
            detail="Student role is not configured"
        )

    try:

        new_user = User(
            full_name=data.full_name.strip(),
            email=email,
            mobile_number=mobile,
            password_hash=hash_password(data.password),
            role_id=student_role.role_id,
            is_active=False
        )

        db.add(new_user)
        db.flush()

        new_student = Student(
            user_id=new_user.user_id,
            admission_number=f"TEMP-{new_user.user_id}",
            gender=data.gender,
            date_of_birth=data.date_of_birth,
            whatsapp_number=data.whatsapp_number,
            college_name=data.college_name,
            department=data.department,
            year_of_study=data.year_of_study,
            address=data.address,
            course_name=data.course_name,
            registration_date=date.today(),
            registration_status="Pending"
        )

        db.add(new_student)
        db.flush()

        new_student.admission_number = generate_admission_number(
            new_student.student_id
        )

        db.commit()
        db.refresh(new_student)

        return {
            "student_id": new_student.student_id,
            "admission_number": new_student.admission_number,
            "user_id": new_user.user_id,
            "full_name": new_user.full_name,
            "email": new_user.email,
            "mobile_number": new_user.mobile_number,
            "gender": new_student.gender,
            "date_of_birth": new_student.date_of_birth,
            "whatsapp_number": new_student.whatsapp_number,
            "college_name": new_student.college_name,
            "department": new_student.department,
            "year_of_study": new_student.year_of_study,
            "address": new_student.address,
            "course_name": new_student.course_name,
            "registration_date": new_student.registration_date,
            "registration_status": new_student.registration_status,
            "student_photo": new_student.student_photo,
            "created_at": new_student.created_at
        }

    except Exception:
        db.rollback()
        raise

@router.get("/", response_model=list[StudentResponse])
def get_students(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(
            "SUPER_ADMIN",
            "ADMIN",
            "TRAINING_COORDINATOR"
        )
    )
):

    students = db.query(Student).join(
        User,
        Student.user_id == User.user_id
    ).order_by(
        Student.student_id.desc()
    ).all()

    return [
        {
            "student_id": s.student_id,
            "admission_number": s.admission_number,
            "user_id": s.user_id,
            "full_name": s.user.full_name,
            "email": s.user.email,
            "mobile_number": s.user.mobile_number,
            "gender": s.gender,
            "date_of_birth": s.date_of_birth,
            "whatsapp_number": s.whatsapp_number,
            "college_name": s.college_name,
            "department": s.department,
            "year_of_study": s.year_of_study,
            "address": s.address,
            "course_name": s.course_name,
            "registration_date": s.registration_date,
            "registration_status": s.registration_status,
            "student_photo": s.student_photo,
            "created_at": s.created_at
        }
        for s in students
    ]


@router.get("/my-profile")
def my_student_profile(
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
            detail="Student profile not found"
        )

    approved_enrollments = (
        db.query(CourseEnrollment, Course)
        .join(
            Course,
            CourseEnrollment.course_id == Course.course_id
        )
        .filter(
            CourseEnrollment.student_id == student.student_id,
            CourseEnrollment.enrollment_status == "Approved"
        )
        .order_by(CourseEnrollment.enrollment_date.desc())
        .all()
    )

    enrolled_courses = [
        {
            "enrollment_id": enrollment.enrollment_id,
            "course_id": course.course_id,
            "course_name": course.course_name,
            "course_category": course.course_category,
            "course_duration": course.course_duration,
            "course_fee": float(course.course_fee),
            "course_mode": course.course_mode,
            "course_level": course.course_level,
            "enrollment_date": enrollment.enrollment_date,
            "enrollment_status": enrollment.enrollment_status
        }
        for enrollment, course in approved_enrollments
    ]

    return {
        "student_id": student.student_id,
        "admission_number": student.admission_number,
        "user_id": current_user.user_id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "mobile_number": current_user.mobile_number,
        "gender": student.gender,
        "date_of_birth": student.date_of_birth,
        "whatsapp_number": student.whatsapp_number,
        "college_name": student.college_name,
        "department": student.department,
        "year_of_study": student.year_of_study,
        "address": student.address,

        # Keep the original registration course separately
        "course_name": student.course_name,

        # Actual approved course enrolments
        "enrolled_courses": enrolled_courses,

        "registration_date": student.registration_date,
        "registration_status": student.registration_status,
        "student_photo": student.student_photo
    }


@router.patch("/my-profile")
def update_my_student_profile(
    data: StudentSelfUpdate,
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
            detail="Student profile not found"
        )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="Please provide at least one field to update"
        )

    # Update mobile number in the users table
    if "mobile_number" in updates:
        mobile = updates.pop("mobile_number")

        if mobile:
            existing_user = db.query(User).filter(
                User.mobile_number == mobile,
                User.user_id != current_user.user_id
            ).first()

            if existing_user:
                raise HTTPException(
                    status_code=400,
                    detail="This mobile number is already registered"
                )

        current_user.mobile_number = mobile

    # Update full name in the users table
    if "full_name" in updates:
        current_user.full_name = updates.pop("full_name")

    # Validate date of birth
    if "date_of_birth" in updates:
        dob = updates["date_of_birth"]

        if dob and dob >= date.today():
            raise HTTPException(
                status_code=400,
                detail="Date of birth must be in the past"
            )

    # Update the remaining permitted student fields
    allowed_fields = {
        "whatsapp_number",
        "gender",
        "date_of_birth",
        "college_name",
        "department",
        "year_of_study",
        "address"
    }

    for field, value in updates.items():
        if field in allowed_fields:
            setattr(student, field, value)

    try:
        db.commit()
        db.refresh(student)
        db.refresh(current_user)

    except Exception:
        db.rollback()
        raise

    approved_enrollments = (
        db.query(CourseEnrollment, Course)
        .join(
            Course,
            CourseEnrollment.course_id == Course.course_id
        )
        .filter(
            CourseEnrollment.student_id == student.student_id,
            CourseEnrollment.enrollment_status == "Approved"
        )
        .order_by(CourseEnrollment.enrollment_date.desc())
        .all()
    )

    enrolled_courses = [
        {
            "enrollment_id": enrollment.enrollment_id,
            "course_id": course.course_id,
            "course_name": course.course_name,
            "course_category": course.course_category,
            "course_duration": course.course_duration,
            "course_fee": float(course.course_fee),
            "course_mode": course.course_mode,
            "course_level": course.course_level,
            "enrollment_date": enrollment.enrollment_date,
            "enrollment_status": enrollment.enrollment_status
        }
        for enrollment, course in approved_enrollments
    ]

    return {
        "student_id": student.student_id,
        "admission_number": student.admission_number,
        "user_id": current_user.user_id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "mobile_number": current_user.mobile_number,
        "gender": student.gender,
        "date_of_birth": student.date_of_birth,
        "whatsapp_number": student.whatsapp_number,
        "college_name": student.college_name,
        "department": student.department,
        "year_of_study": student.year_of_study,
        "address": student.address,
        "course_name": student.course_name,
        "registration_date": student.registration_date,
        "registration_status": student.registration_status,
        "student_photo": student.student_photo,
        "enrolled_courses": enrolled_courses
    }


@router.put("/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: int,
    data: StudentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(
            "SUPER_ADMIN",
            "ADMIN",
            "TRAINING_COORDINATOR"
        )
    )
):

    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    updates = data.model_dump(exclude_unset=True)

    if "mobile_number" in updates:

        mobile = updates["mobile_number"]

        if mobile and not re.fullmatch(r"\d{10}", mobile):
            raise HTTPException(
                status_code=400,
                detail="Mobile number must contain exactly 10 digits"
            )

        existing = db.query(User).filter(
            User.mobile_number == mobile,
            User.user_id != student.user_id
        ).first()

        if existing:
            raise HTTPException(
                status_code=400,
                detail="Mobile number already registered"
            )

        student.user.mobile_number = mobile
        updates.pop("mobile_number")

    if "full_name" in updates:
        student.user.full_name = updates.pop("full_name")

    if "date_of_birth" in updates:
        dob = updates["date_of_birth"]

        if dob and dob >= date.today():
            raise HTTPException(
                status_code=400,
                detail="Date of birth must be in the past"
            )

    for field, value in updates.items():
        setattr(student, field, value)

    db.commit()
    db.refresh(student)

    return {
        "student_id": student.student_id,
        "admission_number": student.admission_number,
        "user_id": student.user_id,
        "full_name": student.user.full_name,
        "email": student.user.email,
        "mobile_number": student.user.mobile_number,
        "gender": student.gender,
        "date_of_birth": student.date_of_birth,
        "whatsapp_number": student.whatsapp_number,
        "college_name": student.college_name,
        "department": student.department,
        "year_of_study": student.year_of_study,
        "address": student.address,
        "course_name": student.course_name,
        "registration_date": student.registration_date,
        "registration_status": student.registration_status,
        "student_photo": student.student_photo,
        "created_at": student.created_at
    }

@router.patch("/{student_id}/status", response_model=StudentResponse)
def update_registration_status(
    student_id: int,
    data: StudentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("SUPER_ADMIN", "ADMIN")
    )
):

    allowed_statuses = [
        "Pending",
        "Approved",
        "Rejected"
    ]

    if data.registration_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid registration status"
        )

    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    student.registration_status = data.registration_status

    # Enable account only after approval
    student.user.is_active = (
        data.registration_status == "Approved"
    )

    db.commit()
    db.refresh(student)

    return {
        "student_id": student.student_id,
        "admission_number": student.admission_number,
        "user_id": student.user_id,
        "full_name": student.user.full_name,
        "email": student.user.email,
        "mobile_number": student.user.mobile_number,
        "gender": student.gender,
        "date_of_birth": student.date_of_birth,
        "whatsapp_number": student.whatsapp_number,
        "college_name": student.college_name,
        "department": student.department,
        "year_of_study": student.year_of_study,
        "address": student.address,
        "course_name": student.course_name,
        "registration_date": student.registration_date,
        "registration_status": student.registration_status,
        "student_photo": student.student_photo,
        "created_at": student.created_at
    }

def get_stored_file_if_exists(directory, filename):

    if not filename:
        return None

    safe_name = Path(filename).name
    file_path = directory / safe_name

    return file_path if file_path.is_file() else None

@router.post("/{student_id}/photo")
def upload_student_photo(
    student_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    check_student_file_access(student, current_user)

    extension = Path(file.filename or "").suffix.lower()

    allowed_types = [".jpg", ".jpeg", ".png"]

    file_bytes = file.file.read(MAX_PHOTO_SIZE + 1)

    if len(file_bytes) > MAX_PHOTO_SIZE:
        raise HTTPException(
            status_code=400,
            detail="Photo size must not exceed 5 MB"
        )

    validate_uploaded_file(
        file_bytes,
        extension,
        allowed_types
    )

    new_filename = f"{uuid4().hex}{extension}"

    new_path = PHOTO_DIR / new_filename

    old_photo = student.student_photo

    try:
        new_path.write_bytes(file_bytes)

        student.student_photo = new_filename

        db.commit()
        db.refresh(student)

    except Exception:
        db.rollback()

        if new_path.exists():
            new_path.unlink()

        raise

    # Remove the previous photo after successful database update
    if old_photo and old_photo != new_filename:
        old_path = get_stored_file_if_exists(
            PHOTO_DIR,
            old_photo
        )

        if old_path:
            old_path.unlink()

    return {
        "message": "Student photo uploaded successfully",
        "student_photo": new_filename
    }

@router.get("/{student_id}/photo")
def get_student_photo(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    check_student_file_access(student, current_user)

    photo_path = get_stored_file(
        PHOTO_DIR,
        student.student_photo
    )

    extension = photo_path.suffix.lower()

    media_type = (
        "image/png"
        if extension == ".png"
        else "image/jpeg"
    )

    return FileResponse(
        photo_path,
        media_type=media_type
    )

@router.post("/{student_id}/documents")
def upload_student_document(
    student_id: int,
    file: UploadFile = File(...),
    document_type: str = Form(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    check_student_file_access(student, current_user)

    allowed_document_types = [
        "ID Proof",
        "10th Certificate",
        "12th Certificate",
        "Degree Certificate",
        "Resume",
        "Other"
    ]

    if document_type not in allowed_document_types:
        raise HTTPException(
            status_code=400,
            detail="Invalid document type"
        )

    original_name = Path(file.filename or "").name

    if not original_name:
        raise HTTPException(
            status_code=400,
            detail="Please select a document"
        )

    extension = Path(original_name).suffix.lower()

    allowed_extensions = [
        ".pdf",
        ".jpg",
        ".jpeg",
        ".png"
    ]

    file_bytes = file.file.read(MAX_DOCUMENT_SIZE + 1)

    if len(file_bytes) > MAX_DOCUMENT_SIZE:
        raise HTTPException(
            status_code=400,
            detail="Document size must not exceed 10 MB"
        )

    validate_uploaded_file(
        file_bytes,
        extension,
        allowed_extensions
    )

    stored_filename = f"{uuid4().hex}{extension}"

    file_path = DOCUMENT_DIR / stored_filename

    try:

        file_path.write_bytes(file_bytes)

        document = StudentDocument(
            student_id=student.student_id,
            document_type=document_type,
            file_name=original_name,
            file_path=stored_filename
        )

        db.add(document)
        db.commit()
        db.refresh(document)

    except Exception:

        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise

    return {
        "message": "Document uploaded successfully",
        "document_id": document.document_id,
        "file_name": document.file_name,
        "document_type": document.document_type,
        "uploaded_at": document.uploaded_at
    }


@router.get("/{student_id}/documents")
def get_student_documents(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    check_student_file_access(student, current_user)

    documents = db.query(StudentDocument).filter(
        StudentDocument.student_id == student_id
    ).order_by(
        StudentDocument.uploaded_at.desc()
    ).all()

    return [
        {
            "document_id": doc.document_id,
            "file_name": doc.file_name,
            "document_type": doc.document_type,
            "uploaded_at": doc.uploaded_at,
            "download_url": (
                f"/api/students/{student_id}/documents/"
                f"{doc.document_id}/download"
            )
        }
        for doc in documents
    ]


@router.get("/{student_id}/documents/{document_id}/download")
def download_student_document(
    student_id: int,
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    check_student_file_access(student, current_user)

    document = db.query(StudentDocument).filter(
        StudentDocument.document_id == document_id,
        StudentDocument.student_id == student_id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    file_path = get_stored_file(
        DOCUMENT_DIR,
        document.file_path
    )

    extension = file_path.suffix.lower()

    media_types = {
        ".pdf": "application/pdf",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png"
    }

    return FileResponse(
        file_path,
        media_type=media_types[extension],
        filename=document.file_name
    )

@router.delete("/{student_id}/documents/{document_id}")
def delete_student_document(
    student_id: int,
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    check_student_file_access(student, current_user)

    document = db.query(StudentDocument).filter(
        StudentDocument.document_id == document_id,
        StudentDocument.student_id == student_id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    file_path = get_stored_file_if_exists(
        DOCUMENT_DIR,
        document.file_path
    )

    try:
        db.delete(document)
        db.commit()

    except Exception:
        db.rollback()
        raise

    if file_path:
        file_path.unlink()

    return {
        "message": "Student document deleted successfully"
    }

