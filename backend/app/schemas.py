from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field


# --- Auth ---
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    reset_code: str = Field(..., min_length=4, max_length=12)
    new_password: str = Field(..., min_length=6)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6)


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    user_code: Optional[str] = None
    roll_number: Optional[str] = None
    branch: Optional[str] = None
    section: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ProfileUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    user_code: Optional[str] = None
    roll_number: Optional[str] = None
    branch: Optional[str] = None
    section: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Admin ---
class UserCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6)
    role: str = Field(..., pattern="^(admin|instructor|student)$")
    user_code: Optional[str] = None
    roll_number: Optional[str] = None
    branch: Optional[str] = None
    section: Optional[str] = None


class UserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = Field(None, pattern="^(admin|instructor|student)$")
    user_code: Optional[str] = None
    roll_number: Optional[str] = None
    branch: Optional[str] = None
    section: Optional[str] = None
    is_active: Optional[bool] = None


class CourseCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=30)
    title: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = None
    instructor_id: Optional[int] = None


class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    instructor_id: Optional[int] = None


class EnrollmentCreate(BaseModel):
    student_id: int
    course_id: int


# --- Topics & Materials ---
class TopicCreate(BaseModel):
    course_id: int
    name: str = Field(..., min_length=2, max_length=150)
    description: Optional[str] = None


class MaterialCreate(BaseModel):
    course_id: int
    topic_id: Optional[int] = None
    title: str = Field(..., min_length=2, max_length=200)
    content_type: str = Field(default="text", pattern="^(text|pdf|link)$")
    content_text: Optional[str] = None
    file_url: Optional[str] = None


# --- Questions & AI ---
class AIGenerateQuestionsRequest(BaseModel):
    course_id: int
    topic_id: int
    difficulty: str = Field(default="medium", pattern="^(easy|medium|hard)$")
    count: int = Field(default=5, ge=1, le=15)
    material_id: Optional[int] = None
    custom_prompt: Optional[str] = None


class QuestionCreate(BaseModel):
    course_id: int
    topic_id: Optional[int] = None
    question_text: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_option: str = Field(..., pattern="^[ABCD]$")
    difficulty: str = Field(default="medium", pattern="^(easy|medium|hard)$")
    explanation: Optional[str] = None


class QuestionUpdate(BaseModel):
    topic_id: Optional[int] = None
    question_text: Optional[str] = None
    option_a: Optional[str] = None
    option_b: Optional[str] = None
    option_c: Optional[str] = None
    option_d: Optional[str] = None
    correct_option: Optional[str] = Field(None, pattern="^[ABCD]$")
    difficulty: Optional[str] = Field(None, pattern="^(easy|medium|hard)$")
    explanation: Optional[str] = None
    status: Optional[str] = Field(None, pattern="^(pending_review|approved|rejected)$")


# --- Assessments ---
class AssessmentCreate(BaseModel):
    course_id: int
    title: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = None
    duration_minutes: int = Field(default=15, ge=1, le=180)
    passing_marks: int = Field(default=50, ge=0, le=100)  # percentage threshold
    scheduled_start: Optional[datetime] = None
    deadline_at: Optional[datetime] = None
    question_ids: List[int] = []
    topic_ids: List[int] = []
    difficulty: str = Field(default="mixed", pattern="^(easy|medium|hard|mixed)$")
    question_count: int = Field(default=5, ge=1, le=50)
    marks_per_question: int = Field(default=1, ge=1, le=10)


class AssessmentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    duration_minutes: Optional[int] = Field(None, ge=1, le=180)
    passing_marks: Optional[int] = Field(None, ge=0, le=100)
    scheduled_start: Optional[datetime] = None
    deadline_at: Optional[datetime] = None
    is_published: Optional[bool] = None
    results_released: Optional[bool] = None


class AssessmentRevokeRequest(BaseModel):
    reason: Optional[str] = "Revoked due to a technical issue. Will be rescheduled shortly."
    reset_attempts: bool = True


class AssessmentRescheduleRequest(BaseModel):
    scheduled_start: Optional[datetime] = None
    deadline_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(None, ge=1, le=180)
    reset_attempts: bool = False


class SaveAnswerRequest(BaseModel):
    question_id: int
    selected_option: str = Field(..., pattern="^[ABCD]$")
