from getpass import getpass

from app.database import Base, engine, SessionLocal
from app.models import Role, User
from app.core.security import hash_password

# Predefined roles
ROLES = [
    {
        "role_name": "SUPER_ADMIN",
        "description": "Complete system access and configuration"
    },
    {
        "role_name": "ADMIN",
        "description": "Student, course, batch and payment management"
    },
    {
        "role_name": "TRAINING_COORDINATOR",
        "description": "Student registration and batch coordination"
    },
    {
        "role_name": "TECHNICAL_TRAINER",
        "description": "Attendance, assignments and student progress"
    },
    {
        "role_name": "STUDENT",
        "description": "Personal learning and course access"
    }
]

def initialize_database():

    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try:

        # Create roles
        for role_data in ROLES:

            existing_role = db.query(Role).filter(
                Role.role_name == role_data["role_name"]
            ).first()

            if not existing_role:

                db.add(Role(**role_data))

        db.commit()

        print("\nFive roles initialized successfully.")

        # Check Super Admin
        super_admin_role = db.query(Role).filter(
            Role.role_name == "SUPER_ADMIN"
        ).first()

        existing_admin = db.query(User).filter(
            User.role_id == super_admin_role.role_id
        ).first()

        if existing_admin:

            print("Super Admin account already exists.")
            return

        print("\nCreate your first Super Admin account.")

        full_name = input("Full Name: ").strip()
        email = input("Email: ").strip().lower()
        mobile = input("Mobile Number (optional): ").strip() or None

        password = getpass("Password: ")
        confirm_password = getpass("Confirm Password: ")

        if not full_name or not email:
            raise ValueError("Name and email are required.")

        if password != confirm_password:
            raise ValueError("Passwords do not match.")

        if len(password) < 8:
            raise ValueError("Password must contain at least 8 characters.")

        if len(password.encode("utf-8")) > 72:
            raise ValueError("Password exceeds 72 UTF-8 bytes.")

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            raise ValueError("This email already exists.")

        new_admin = User(
            full_name=full_name,
            email=email,
            mobile_number=mobile,
            password_hash=hash_password(password),
            role_id=super_admin_role.role_id,
            is_active=True
        )

        db.add(new_admin)
        db.commit()

        print("\nSuper Admin created successfully!")
        print("Email:", email)
        print("Role: SUPER_ADMIN")

    except Exception as error:

        db.rollback()
        print("\nInitialization failed:", error)

    finally:

        db.close()

if __name__ == "__main__":
    initialize_database()