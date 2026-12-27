from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, UserRole, Course, Enrollment, Assessment, AssessmentAttempt
from app.schemas import UserCreate, UserUpdate, UserOut, CourseCreate, CourseUpdate, EnrollmentCreate
from app.auth import require_admin, hash_password

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/stats")
def get_admin_stats(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    return {
        "total_users": db.query(User).count(),
        "total_students": db.query(User).filter(User.role == UserRole.student).count(),
        "total_instructors": db.query(User).filter(User.role == UserRole.instructor).count(),
        "total_courses": db.query(Course).count(),
        "total_enrollments": db.query(Enrollment).count(),
        "total_assessments": db.query(Assessment).count(),
        "total_attempts": db.query(AssessmentAttempt).count(),
    }


@router.get("/users")
def list_users(
    role: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == UserRole(role))
    if search:
        like = f"%{search.strip()}%"
        query = query.filter((User.name.ilike(like)) | (User.email.ilike(like)) | (User.roll_number.ilike(like)))
    users = query.order_by(User.created_at.desc()).all()
    return [UserOut.model_validate(u) for u in users]


@router.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email is already registered")
    user = User(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        password_hash=hash_password(payload.password),
        role=UserRole(payload.role),
        user_code=payload.user_code.strip() if payload.user_code else None,
        roll_number=payload.roll_number.strip() if payload.roll_number else None,
        branch=payload.branch.strip() if payload.branch else None,
        section=payload.section.strip() if payload.section else None,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(user_id: int, payload: UserUpdate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.role is not None:
        user.role = UserRole(payload.role)
    if payload.user_code is not None:
        user.user_code = payload.user_code.strip() or None
    if payload.roll_number is not None:
        user.roll_number = payload.roll_number.strip() or None
    if payload.branch is not None:
        user.branch = payload.branch.strip() or None
    if payload.section is not None:
        user.section = payload.section.strip() or None
    if payload.is_active is not None:
        user.is_active = payload.is_active
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.get("/courses")
def list_courses(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    query = db.query(Course)
    if search:
        like = f"%{search.strip()}%"
        query = query.filter((Course.title.ilike(like)) | (Course.code.ilike(like)))
    courses = query.order_by(Course.created_at.desc()).all()
    result = []
    for c in courses:
        result.append(
            {
                "id": c.id,
                "code": c.code,
                "title": c.title,
                "description": c.description,
                "instructor_id": c.instructor_id,
                "instructor_name": c.instructor.name if c.instructor else None,
                "enrolled_count": len(c.enrollments),
                "created_at": c.created_at,
            }
        )
    return result


@router.post("/courses", status_code=status.HTTP_201_CREATED)
def create_course(payload: CourseCreate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    if db.query(Course).filter(Course.code == payload.code.strip().upper()).first():
        raise HTTPException(status_code=400, detail="Course code already exists")
    if payload.instructor_id:
        inst = db.query(User).filter(User.id == payload.instructor_id, User.role == UserRole.instructor).first()
        if not inst:
            raise HTTPException(status_code=400, detail="Invalid instructor ID")
    course = Course(
        code=payload.code.strip().upper(),
        title=payload.title.strip(),
        description=payload.description,
        instructor_id=payload.instructor_id,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return {
        "id": course.id,
        "code": course.code,
        "title": course.title,
        "description": course.description,
        "instructor_id": course.instructor_id,
        "instructor_name": course.instructor.name if course.instructor else None,
        "enrolled_count": 0,
        "created_at": course.created_at,
    }


@router.patch("/courses/{course_id}")
def update_course(course_id: int, payload: CourseUpdate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    if payload.title is not None:
        course.title = payload.title.strip()
    if payload.description is not None:
        course.description = payload.description
    if payload.instructor_id is not None:
        inst = db.query(User).filter(User.id == payload.instructor_id, User.role == UserRole.instructor).first()
        if not inst:
            raise HTTPException(status_code=400, detail="Invalid instructor ID")
        course.instructor_id = payload.instructor_id
    db.commit()
    db.refresh(course)
    return {"message": "Course updated", "id": course.id}


@router.get("/enrollments")
def list_enrollments(course_id: Optional[int] = Query(None), db: Session = Depends(get_db), _: User = Depends(require_admin)):
    query = db.query(Enrollment)
    if course_id:
        query = query.filter(Enrollment.course_id == course_id)
    rows = query.order_by(Enrollment.enrolled_at.desc()).all()
    return [
        {
            "id": e.id,
            "student_id": e.student_id,
            "student_name": e.student.name,
            "student_email": e.student.email,
            "roll_number": e.student.roll_number,
            "course_id": e.course_id,
            "course_code": e.course.code,
            "course_title": e.course.title,
            "enrolled_at": e.enrolled_at,
        }
        for e in rows
    ]


@router.post("/enrollments", status_code=status.HTTP_201_CREATED)
def enroll_student(payload: EnrollmentCreate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    student = db.query(User).filter(User.id == payload.student_id, User.role == UserRole.student).first()
    if not student:
        raise HTTPException(status_code=400, detail="Invalid student ID")
    course = db.query(Course).filter(Course.id == payload.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    existing = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == payload.student_id, Enrollment.course_id == payload.course_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Student is already enrolled in this course")
    enrollment = Enrollment(student_id=payload.student_id, course_id=payload.course_id)
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    return {"id": enrollment.id, "message": "Student enrolled successfully"}


@router.delete("/enrollments/{enrollment_id}")
def remove_enrollment(enrollment_id: int, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    enrollment = db.query(Enrollment).filter(Enrollment.id == enrollment_id).first()
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    db.delete(enrollment)
    db.commit()
    return {"message": "Enrollment removed"}
