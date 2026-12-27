import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from sqlalchemy import inspect, text
from app.config import settings
from app.database import Base, engine
from app.routers import auth, admin, instructor, student

Base.metadata.create_all(bind=engine)


def _ensure_columns():
    insp = inspect(engine)
    with engine.begin() as conn:
        if "users" in insp.get_table_names():
            ucols = {c["name"] for c in insp.get_columns("users")}
            for col_name, col_def in [
                ("user_code", "VARCHAR(50) NULL"),
                ("branch", "VARCHAR(100) NULL"),
                ("section", "VARCHAR(50) NULL"),
                ("phone", "VARCHAR(30) NULL"),
                ("bio", "TEXT NULL"),
                ("avatar_url", "VARCHAR(500) NULL"),
            ]:
                if col_name not in ucols:
                    conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}"))
        if "assessments" in insp.get_table_names():
            cols = {c["name"] for c in insp.get_columns("assessments")}
            if "scheduled_start" not in cols:
                conn.execute(text("ALTER TABLE assessments ADD COLUMN scheduled_start DATETIME NULL"))
            if "deadline_at" not in cols:
                conn.execute(text("ALTER TABLE assessments ADD COLUMN deadline_at DATETIME NULL"))
            if "is_revoked" not in cols:
                conn.execute(text("ALTER TABLE assessments ADD COLUMN is_revoked BOOLEAN NOT NULL DEFAULT 0"))
            if "revoke_reason" not in cols:
                conn.execute(text("ALTER TABLE assessments ADD COLUMN revoke_reason TEXT NULL"))
            if "topic_ids_json" not in cols:
                conn.execute(text("ALTER TABLE assessments ADD COLUMN topic_ids_json TEXT NULL"))
            if "difficulty" not in cols:
                conn.execute(text("ALTER TABLE assessments ADD COLUMN difficulty VARCHAR(20) NOT NULL DEFAULT 'mixed'"))
            if "question_count" not in cols:
                conn.execute(text("ALTER TABLE assessments ADD COLUMN question_count INT NOT NULL DEFAULT 5"))
            if "marks_per_question" not in cols:
                conn.execute(text("ALTER TABLE assessments ADD COLUMN marks_per_question INT NOT NULL DEFAULT 1"))
        if "assessment_attempts" in insp.get_table_names():
            cols = {c["name"] for c in insp.get_columns("assessment_attempts")}
            if "ai_feedback" not in cols:
                conn.execute(text("ALTER TABLE assessment_attempts ADD COLUMN ai_feedback TEXT NULL"))


_ensure_columns()

app = FastAPI(
    title="Student Learning & Performance Analytics Platform",
    description="Full-stack academic platform with Gemini AI question generation & personalized recommendations",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(instructor.router)
app.include_router(student.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "student-analytics-platform"}
