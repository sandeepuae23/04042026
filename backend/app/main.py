from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.database import engine, Base
import app.models  # noqa: ensure all models are registered
import os
from app.routers import (
    auth, users, sessions, attendance, tests, results,
    feedback, enrollments, notifications, certificates, lessons,
    uploads, discussions, assignments, notes, announcements,
    reviews, learning_paths, wishlists, audit, analytics,
    calendar, bulk, course_import, ai, time_tracking, search,
    approvals,
)

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="LMS API",
    description="Offline Learning Management System",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(sessions.router)
app.include_router(attendance.router)
app.include_router(tests.router)
app.include_router(results.router)
app.include_router(feedback.router)
app.include_router(enrollments.router)
app.include_router(notifications.router)
app.include_router(certificates.router)
app.include_router(lessons.router)
app.include_router(uploads.router)
app.include_router(discussions.router)
app.include_router(assignments.router)
app.include_router(notes.router)
app.include_router(announcements.router)
app.include_router(reviews.router)
app.include_router(learning_paths.router)
app.include_router(wishlists.router)
app.include_router(audit.router)
app.include_router(analytics.router)
app.include_router(calendar.router)
app.include_router(bulk.router)
app.include_router(course_import.router)
app.include_router(ai.router)
app.include_router(time_tracking.router)
app.include_router(search.router)
app.include_router(approvals.router)

# Serve uploaded files
UPLOAD_DIR = "/app/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "message": "LMS API is running"}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}
