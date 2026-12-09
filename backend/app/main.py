from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import engine
from app.routers import auth, users, students
from app import models
from app.routers import courses, course_enrollments

app = FastAPI(
    title="Kenstack LearnHub API",
    description="Training and Learning Management Portal",
    version="1.0.0"
)

# Frontend CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(students.router)
app.include_router(courses.router)
app.include_router(course_enrollments.router)

@app.get("/")
def home():
    return {
        "message": "Welcome to Kenstack LearnHub API",
        "status": "Running"
    }

@app.get("/api/health")
def health():
    return {
        "status": "Healthy",
        "application": "Kenstack LearnHub"
    }

@app.get("/api/db-health")
def database_health():

    try:

        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "Connected",
            "database": "kenstack_learnhub"
        }

    except Exception:

        return {
            "status": "Failed",
            "detail": "Database connection failed"
        }