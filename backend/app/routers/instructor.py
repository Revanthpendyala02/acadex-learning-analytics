import json
import os
import random
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import (
    User,
    Course,
    Enrollment,
    Topic,
    LearningMaterial,
    Question,
    QuestionStatus,
    DifficultyLevel,
    Assessment,
    AssessmentQuestion,
    AssessmentAttempt,
    AttemptAnswer,
    AttemptStatus,
)
from app.schemas import (
    TopicCreate,
    MaterialCreate,
    AIGenerateQuestionsRequest,
    QuestionCreate,
    QuestionUpdate,
    AssessmentCreate,
    AssessmentUpdate,
    AssessmentRevokeRequest,
    AssessmentRescheduleRequest,
)
from app.auth import require_instructor
from app.services.ai_service import generate_mcq_questions, is_gemini_configured
from app.services.doc_service import build_material_pdf, build_material_doc

router = APIRouter(prefix="/api/instructor", tags=["Instructor"])


@router.get("/ai/status")
def get_ai_status(_: User = Depends(require_instructor)):
    return {"gemini_configured": is_gemini_configured()}


def _verify_course_owner(db: Session, course_id: int, instructor_id: int) -> Course:
    course = db.query(Course).filter(Course.id == course_id, Course.instructor_id == instructor_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found or not assigned to you")
    return course


@router.get("/courses")
def list_my_courses(db: Session = Depends(get_db), current_user: User = Depends(require_instructor)):
    courses = db.query(Course).filter(Course.instructor_id == current_user.id).order_by(Course.created_at.desc()).all()
    return [
        {
            "id": c.id,
            "code": c.code,
            "title": c.title,
            "description": c.description,
            "enrolled_count": len(c.enrollments),
            "topics_count": len(c.topics),
            "materials_count": len(c.materials),
            "assessments_count": len(c.assessments),
            "topics": [{"id": t.id, "name": t.name, "description": t.description} for t in c.topics],
        }
        for c in courses
    ]


@router.post("/topics", status_code=status.HTTP_201_CREATED)
def create_topic(payload: TopicCreate, db: Session = Depends(get_db), current_user: User = Depends(require_instructor)):
    _verify_course_owner(db, payload.course_id, current_user.id)
    topic = Topic(course_id=payload.course_id, name=payload.name.strip(), description=payload.description)
    db.add(topic)
    db.commit()
    db.refresh(topic)
    return {"id": topic.id, "course_id": topic.course_id, "name": topic.name, "description": topic.description}


@router.get("/materials")
def list_materials(
    course_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    course_ids = [c.id for c in db.query(Course).filter(Course.instructor_id == current_user.id).all()]
    if not course_ids:
        return []
    query = db.query(LearningMaterial).filter(LearningMaterial.course_id.in_(course_ids))
    if course_id:
        query = query.filter(LearningMaterial.course_id == course_id)
    if search:
        like = f"%{search.strip()}%"
        query = query.filter((LearningMaterial.title.ilike(like)) | (LearningMaterial.content_text.ilike(like)))
    materials = query.order_by(LearningMaterial.created_at.desc()).all()
    return [
        {
            "id": m.id,
            "course_id": m.course_id,
            "course_title": m.course.title if m.course else None,
            "topic_id": m.topic_id,
            "topic_name": m.topic.name if m.topic else None,
            "title": m.title,
            "content_type": m.content_type,
            "content_text": m.content_text,
            "file_url": m.file_url,
            "created_at": m.created_at,
        }
        for m in materials
    ]


@router.post("/materials", status_code=status.HTTP_201_CREATED)
def create_material(
    payload: MaterialCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    _verify_course_owner(db, payload.course_id, current_user.id)
    material = LearningMaterial(
        course_id=payload.course_id,
        topic_id=payload.topic_id,
        title=payload.title.strip(),
        content_type=payload.content_type,
        content_text=payload.content_text,
        file_url=payload.file_url,
        uploaded_by=current_user.id,
    )
    db.add(material)
    db.commit()
    db.refresh(material)
    return {"id": material.id, "title": material.title, "message": "Learning material added"}


@router.post("/materials/upload", status_code=status.HTTP_201_CREATED)
async def upload_material_file(
    course_id: int = Form(...),
    title: str = Form(...),
    topic_id: Optional[int] = Form(None),
    content_text: Optional[str] = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    _verify_course_owner(db, course_id, current_user.id)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(file.filename or "")[1]
    safe_name = f"{uuid.uuid4().hex}{ext}"
    dest_path = os.path.join(settings.UPLOAD_DIR, safe_name)
    data = await file.read()
    with open(dest_path, "wb") as f:
        f.write(data)

    extracted_text = content_text
    if not extracted_text and ext.lower() in {".txt", ".md"}:
        try:
            extracted_text = data.decode("utf-8", errors="ignore")[:10000]
        except Exception:
            pass

    material = LearningMaterial(
        course_id=course_id,
        topic_id=topic_id,
        title=title.strip(),
        content_type="pdf" if ext.lower() == ".pdf" else ("doc" if ext.lower() in {".doc", ".docx"} else "text"),
        content_text=extracted_text,
        file_url=f"/uploads/{safe_name}",
        uploaded_by=current_user.id,
    )
    db.add(material)
    db.commit()
    db.refresh(material)
    return {"id": material.id, "file_url": material.file_url, "message": "File uploaded successfully"}


@router.get("/materials/{material_id}/download")
def download_instructor_material(
    material_id: int,
    format: str = Query("pdf", pattern="^(pdf|doc)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    mat = db.query(LearningMaterial).filter(LearningMaterial.id == material_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="Material not found")
    _verify_course_owner(db, mat.course_id, current_user.id)

    course_title = mat.course.title if mat.course else "Course"
    topic_name = mat.topic.name if mat.topic else "General"
    safe_slug = "".join(c if c.isalnum() or c in "-_" else "_" for c in mat.title)[:60]

    if format == "doc":
        content = build_material_doc(mat.title, course_title, topic_name, mat.content_text or "")
        return Response(
            content=content,
            media_type="application/msword",
            headers={"Content-Disposition": f'attachment; filename="{safe_slug}.doc"'},
        )

    pdf_bytes = build_material_pdf(mat.title, course_title, topic_name, mat.content_text or "")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_slug}.pdf"'},
    )


@router.post("/ai/generate-questions")
def ai_generate_questions(
    payload: AIGenerateQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    course = _verify_course_owner(db, payload.course_id, current_user.id)
    topic = db.query(Topic).filter(Topic.id == payload.topic_id, Topic.course_id == course.id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found in this course")

    material_text = None
    if payload.material_id:
        mat = (
            db.query(LearningMaterial)
            .filter(LearningMaterial.id == payload.material_id, LearningMaterial.course_id == course.id)
            .first()
        )
        if mat and mat.content_text:
            material_text = mat.content_text

    try:
        ai_result = generate_mcq_questions(
            course_title=course.title,
            topic_name=topic.name,
            difficulty=payload.difficulty,
            count=payload.count,
            material_text=material_text,
            custom_prompt=payload.custom_prompt,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"AI Question Generation failed: {exc}")

    created_questions = []
    for item in ai_result["questions"]:
        q = Question(
            course_id=course.id,
            topic_id=topic.id,
            created_by=current_user.id,
            question_text=item["question_text"],
            option_a=item["option_a"],
            option_b=item["option_b"],
            option_c=item["option_c"],
            option_d=item["option_d"],
            correct_option=item["correct_option"],
            difficulty=DifficultyLevel(payload.difficulty),
            explanation=item.get("explanation"),
            is_ai_generated=True,
            status=QuestionStatus.approved,  # Auto-approved for immediate use in assessments
        )
        db.add(q)
        created_questions.append(q)

    db.commit()
    for q in created_questions:
        db.refresh(q)

    return {
        "ai_used": ai_result["ai_used"],
        "model": ai_result["model"],
        "note": ai_result["note"],
        "count": len(created_questions),
        "questions": [
            {
                "id": q.id,
                "question_text": q.question_text,
                "option_a": q.option_a,
                "option_b": q.option_b,
                "option_c": q.option_c,
                "option_d": q.option_d,
                "correct_option": q.correct_option,
                "difficulty": q.difficulty.value,
                "explanation": q.explanation,
                "status": q.status.value,
                "is_ai_generated": q.is_ai_generated,
            }
            for q in created_questions
        ],
    }


@router.get("/questions")
def list_questions(
    course_id: Optional[int] = Query(None),
    topic_id: Optional[int] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    difficulty: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    course_ids = [c.id for c in db.query(Course).filter(Course.instructor_id == current_user.id).all()]
    if not course_ids:
        return []
    query = db.query(Question).filter(Question.course_id.in_(course_ids))
    if course_id:
        query = query.filter(Question.course_id == course_id)
    if topic_id:
        query = query.filter(Question.topic_id == topic_id)
    if status_filter:
        query = query.filter(Question.status == QuestionStatus(status_filter))
    if difficulty:
        query = query.filter(Question.difficulty == DifficultyLevel(difficulty))
    if search:
        query = query.filter(Question.question_text.ilike(f"%{search.strip()}%"))

    questions = query.order_by(Question.created_at.desc()).all()
    return [
        {
            "id": q.id,
            "course_id": q.course_id,
            "course_title": q.course.title if q.course else None,
            "topic_id": q.topic_id,
            "topic_name": q.topic.name if q.topic else None,
            "question_text": q.question_text,
            "option_a": q.option_a,
            "option_b": q.option_b,
            "option_c": q.option_c,
            "option_d": q.option_d,
            "correct_option": q.correct_option,
            "difficulty": q.difficulty.value,
            "explanation": q.explanation,
            "is_ai_generated": q.is_ai_generated,
            "status": q.status.value,
            "created_at": q.created_at,
        }
        for q in questions
    ]


@router.post("/questions", status_code=status.HTTP_201_CREATED)
def create_question(
    payload: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    _verify_course_owner(db, payload.course_id, current_user.id)
    q = Question(
        course_id=payload.course_id,
        topic_id=payload.topic_id,
        created_by=current_user.id,
        question_text=payload.question_text.strip(),
        option_a=payload.option_a.strip(),
        option_b=payload.option_b.strip(),
        option_c=payload.option_c.strip(),
        option_d=payload.option_d.strip(),
        correct_option=payload.correct_option,
        difficulty=DifficultyLevel(payload.difficulty),
        explanation=payload.explanation,
        is_ai_generated=False,
        status=QuestionStatus.approved,
    )
    db.add(q)
    db.commit()
    db.refresh(q)
    return {"id": q.id, "status": q.status.value, "message": "Question created"}


@router.patch("/questions/{question_id}")
def update_question(
    question_id: int,
    payload: QuestionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    _verify_course_owner(db, q.course_id, current_user.id)

    for field in ["topic_id", "question_text", "option_a", "option_b", "option_c", "option_d", "correct_option", "explanation"]:
        val = getattr(payload, field)
        if val is not None:
            setattr(q, field, val.strip() if isinstance(val, str) else val)
    if payload.difficulty is not None:
        q.difficulty = DifficultyLevel(payload.difficulty)
    if payload.status is not None:
        q.status = QuestionStatus(payload.status)

    db.commit()
    db.refresh(q)
    return {"id": q.id, "status": q.status.value, "message": "Question updated"}


@router.post("/questions/approve-all")
def approve_all_pending_questions(
    course_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    course_ids = [c.id for c in db.query(Course).filter(Course.instructor_id == current_user.id).all()]
    if not course_ids:
        return {"approved_count": 0}
    query = db.query(Question).filter(
        Question.course_id.in_(course_ids),
        Question.status == QuestionStatus.pending_review,
    )
    if course_id:
        query = query.filter(Question.course_id == course_id)
    pending = query.all()
    for q in pending:
        q.status = QuestionStatus.approved
    db.commit()
    return {"approved_count": len(pending)}


@router.get("/assessments")
def list_assessments(
    course_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    course_ids = [c.id for c in db.query(Course).filter(Course.instructor_id == current_user.id).all()]
    if not course_ids:
        return []
    query = db.query(Assessment).filter(Assessment.course_id.in_(course_ids))
    if course_id:
        query = query.filter(Assessment.course_id == course_id)
    assessments = query.order_by(Assessment.created_at.desc()).all()
    return [
        {
            "id": a.id,
            "course_id": a.course_id,
            "course_title": a.course.title if a.course else None,
            "title": a.title,
            "description": a.description,
            "duration_minutes": a.duration_minutes,
            "passing_marks": a.passing_marks,
            "total_marks": a.total_marks,
            "question_count": a.question_count or len(a.assessment_questions),
            "attempt_count": len(a.attempts),
            "is_published": a.is_published,
            "results_released": a.results_released,
            "is_revoked": a.is_revoked,
            "revoke_reason": a.revoke_reason,
            "scheduled_start": a.scheduled_start,
            "deadline_at": a.deadline_at,
            "created_at": a.created_at,
        }
        for a in assessments
    ]


@router.post("/assessments", status_code=status.HTTP_201_CREATED)
def create_assessment(
    payload: AssessmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    course = _verify_course_owner(db, payload.course_id, current_user.id)

    if payload.scheduled_start and payload.deadline_at and payload.deadline_at <= payload.scheduled_start:
        raise HTTPException(status_code=400, detail="Submission deadline must be after the scheduled start time")

    selected_questions = []

    if payload.topic_ids:
        # Build a larger pool (at least 2x question_count) so each student gets randomized questions (some shared, some unique)
        target_pool_size = max(payload.question_count * 2, payload.question_count + 4)
        q_query = db.query(Question).filter(
            Question.course_id == payload.course_id,
            Question.topic_id.in_(payload.topic_ids),
            Question.status == QuestionStatus.approved,
        )
        if payload.difficulty != "mixed":
            q_query = q_query.filter(Question.difficulty == DifficultyLevel(payload.difficulty))

        pool = q_query.all()
        if len(pool) < target_pool_size:
            needed = target_pool_size - len(pool)
            topics = db.query(Topic).filter(Topic.id.in_(payload.topic_ids), Topic.course_id == course.id).all()
            if not topics:
                raise HTTPException(status_code=400, detail="No valid topics found for this course")
            diff_to_gen = "medium" if payload.difficulty == "mixed" else payload.difficulty
            per_topic = max(1, needed // len(topics))
            remaining = needed
            for idx, t in enumerate(topics):
                if remaining <= 0:
                    break
                take = remaining if idx == len(topics) - 1 else min(remaining, per_topic)
                mat = (
                    db.query(LearningMaterial)
                    .filter(LearningMaterial.course_id == course.id, LearningMaterial.topic_id == t.id)
                    .first()
                )
                ai_res = generate_mcq_questions(
                    course_title=course.title,
                    topic_name=t.name,
                    difficulty=diff_to_gen,
                    count=take,
                    material_text=mat.content_text if mat else None,
                )
                for item in ai_res["questions"]:
                    new_q = Question(
                        course_id=course.id,
                        topic_id=t.id,
                        created_by=current_user.id,
                        question_text=item["question_text"],
                        option_a=item["option_a"],
                        option_b=item["option_b"],
                        option_c=item["option_c"],
                        option_d=item["option_d"],
                        correct_option=item["correct_option"],
                        difficulty=DifficultyLevel(diff_to_gen),
                        explanation=item.get("explanation"),
                        is_ai_generated=True,
                        status=QuestionStatus.approved,
                    )
                    db.add(new_q)
                    pool.append(new_q)
                remaining -= take
            db.flush()

        random.shuffle(pool)
        selected_questions = pool[: payload.question_count]
    elif payload.question_ids:
        questions = (
            db.query(Question)
            .filter(Question.id.in_(payload.question_ids), Question.course_id == payload.course_id)
            .all()
        )
        if len(questions) != len(set(payload.question_ids)):
            raise HTTPException(status_code=400, detail="Some selected questions were not found in this course")
        selected_questions = questions
    else:
        raise HTTPException(status_code=400, detail="Select at least one topic to generate/pick random questions")

    total_marks = len(selected_questions) * payload.marks_per_question
    assessment = Assessment(
        course_id=payload.course_id,
        title=payload.title.strip(),
        description=payload.description,
        duration_minutes=payload.duration_minutes,
        passing_marks=payload.passing_marks,
        total_marks=total_marks,
        topic_ids_json=json.dumps(payload.topic_ids) if payload.topic_ids else None,
        difficulty=payload.difficulty,
        question_count=len(selected_questions),
        marks_per_question=payload.marks_per_question,
        scheduled_start=payload.scheduled_start,
        deadline_at=payload.deadline_at,
        is_published=False,
        results_released=False,
        created_by=current_user.id,
    )
    db.add(assessment)
    db.flush()

    for q in selected_questions:
        db.add(AssessmentQuestion(assessment_id=assessment.id, question_id=q.id, marks=payload.marks_per_question))

    db.commit()
    db.refresh(assessment)
    return {
        "id": assessment.id,
        "title": assessment.title,
        "total_marks": total_marks,
        "question_count": len(selected_questions),
        "message": "Assessment created with randomly selected questions",
    }


@router.patch("/assessments/{assessment_id}")
def update_assessment(
    assessment_id: int,
    payload: AssessmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    _verify_course_owner(db, assessment.course_id, current_user.id)

    if payload.is_published is True:
        has_pool = bool(assessment.topic_ids_json) or bool(assessment.assessment_questions)
        if not has_pool:
            raise HTTPException(status_code=400, detail="Cannot publish an assessment with no questions or topics")

    for field in [
        "title",
        "description",
        "duration_minutes",
        "passing_marks",
        "scheduled_start",
        "deadline_at",
        "is_published",
        "results_released",
    ]:
        val = getattr(payload, field)
        if val is not None:
            setattr(assessment, field, val.strip() if isinstance(val, str) else val)

    db.commit()
    db.refresh(assessment)
    return {
        "id": assessment.id,
        "is_published": assessment.is_published,
        "results_released": assessment.results_released,
        "message": "Assessment updated",
    }


@router.post("/assessments/{assessment_id}/revoke")
def revoke_assessment(
    assessment_id: int,
    payload: AssessmentRevokeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    _verify_course_owner(db, assessment.course_id, current_user.id)

    assessment.is_revoked = True
    assessment.is_published = False
    assessment.revoke_reason = payload.reason or "Revoked due to a technical problem."
    cleared = 0
    if payload.reset_attempts:
        attempts = db.query(AssessmentAttempt).filter(AssessmentAttempt.assessment_id == assessment.id).all()
        cleared = len(attempts)
        for att in attempts:
            db.delete(att)

    db.commit()
    return {
        "id": assessment.id,
        "is_revoked": True,
        "cleared_attempts": cleared,
        "message": "Assessment revoked. You can now reschedule it when ready.",
    }


@router.post("/assessments/{assessment_id}/reschedule")
def reschedule_assessment(
    assessment_id: int,
    payload: AssessmentRescheduleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    _verify_course_owner(db, assessment.course_id, current_user.id)

    if payload.scheduled_start and payload.deadline_at and payload.deadline_at <= payload.scheduled_start:
        raise HTTPException(status_code=400, detail="Submission deadline must be after the scheduled start time")

    assessment.scheduled_start = payload.scheduled_start
    assessment.deadline_at = payload.deadline_at
    if payload.duration_minutes is not None:
        assessment.duration_minutes = payload.duration_minutes

    assessment.is_revoked = False
    assessment.revoke_reason = None
    assessment.is_published = True

    if payload.reset_attempts:
        for att in db.query(AssessmentAttempt).filter(AssessmentAttempt.assessment_id == assessment.id).all():
            db.delete(att)

    db.commit()
    return {
        "id": assessment.id,
        "is_revoked": False,
        "is_published": True,
        "scheduled_start": assessment.scheduled_start,
        "deadline_at": assessment.deadline_at,
        "message": "Assessment rescheduled and republished to students.",
    }


@router.get("/analytics")
def get_instructor_analytics(
    course_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    courses_q = db.query(Course).filter(Course.instructor_id == current_user.id)
    if course_id:
        courses_q = courses_q.filter(Course.id == course_id)
    courses = courses_q.all()
    course_ids = [c.id for c in courses]

    if not course_ids:
        return {
            "summary": {"total_courses": 0, "total_assessments": 0, "total_attempts": 0, "avg_score": 0, "pass_rate": 0},
            "topic_performance": [],
            "student_results": [],
        }

    assessments = db.query(Assessment).filter(Assessment.course_id.in_(course_ids)).all()
    assessment_ids = [a.id for a in assessments]

    attempts = []
    if assessment_ids:
        attempts = (
            db.query(AssessmentAttempt)
            .filter(
                AssessmentAttempt.assessment_id.in_(assessment_ids),
                AssessmentAttempt.status.in_([AttemptStatus.submitted, AttemptStatus.timed_out]),
            )
            .order_by(AssessmentAttempt.submitted_at.desc())
            .all()
        )

    total_attempts = len(attempts)
    avg_score = round(sum(a.percentage for a in attempts) / total_attempts, 1) if total_attempts else 0.0
    passed_count = sum(1 for a in attempts if a.passed)
    pass_rate = round((passed_count / total_attempts) * 100, 1) if total_attempts else 0.0

    # Topic-wise accuracy calculated from actual AttemptAnswer DB records
    attempt_ids = [a.id for a in attempts]
    topic_stats = {}
    if attempt_ids:
        answers = db.query(AttemptAnswer).filter(AttemptAnswer.attempt_id.in_(attempt_ids)).all()
        for ans in answers:
            q = ans.question
            if not q or not q.topic:
                continue
            tid = q.topic.id
            if tid not in topic_stats:
                topic_stats[tid] = {
                    "topic_id": tid,
                    "topic_name": q.topic.name,
                    "course_title": q.course.title if q.course else "",
                    "correct": 0,
                    "total": 0,
                }
            topic_stats[tid]["total"] += 1
            if ans.is_correct:
                topic_stats[tid]["correct"] += 1

    topic_performance = []
    for t in topic_stats.values():
        pct = round((t["correct"] / t["total"]) * 100, 1) if t["total"] else 0.0
        topic_performance.append({**t, "accuracy_percentage": pct})

    student_results = [
        {
            "attempt_id": a.id,
            "student_id": a.student_id,
            "student_name": a.student.name if a.student else "Unknown",
            "roll_number": a.student.roll_number if a.student else None,
            "course_title": a.assessment.course.title if a.assessment and a.assessment.course else "",
            "assessment_title": a.assessment.title if a.assessment else "",
            "score": a.score,
            "total_marks": a.total_marks,
            "percentage": round(a.percentage, 1),
            "passed": a.passed,
            "ai_feedback": a.ai_feedback,
            "status": a.status.value,
            "submitted_at": a.submitted_at,
        }
        for a in attempts
    ]

    # Enrolled students roster + per-student analytics in instructor's courses
    enrollments = (
        db.query(Enrollment)
        .filter(Enrollment.course_id.in_(course_ids))
        .order_by(Enrollment.enrolled_at.desc())
        .all()
    )
    student_map = {}
    for en in enrollments:
        stu = en.student
        if not stu:
            continue
        if stu.id not in student_map:
            stu_attempts = [a for a in attempts if a.student_id == stu.id]
            stu_avg = round(sum(a.percentage for a in stu_attempts) / len(stu_attempts), 1) if stu_attempts else 0.0
            stu_passed = sum(1 for a in stu_attempts if a.passed)
            student_map[stu.id] = {
                "student_id": stu.id,
                "name": stu.name,
                "email": stu.email,
                "roll_number": stu.roll_number,
                "user_code": stu.user_code,
                "branch": stu.branch,
                "section": stu.section,
                "avatar_url": stu.avatar_url,
                "courses": [],
                "attempts_count": len(stu_attempts),
                "avg_percentage": stu_avg,
                "passed_count": stu_passed,
            }
        if en.course:
            student_map[stu.id]["courses"].append(f"{en.course.code} — {en.course.title}")

    # Score distribution buckets for vibrant pie/bar visualization
    dist = {"0-49%": 0, "50-69%": 0, "70-89%": 0, "90-100%": 0}
    for a in attempts:
        if a.percentage < 50:
            dist["0-49%"] += 1
        elif a.percentage < 70:
            dist["50-69%"] += 1
        elif a.percentage < 90:
            dist["70-89%"] += 1
        else:
            dist["90-100%"] += 1
    score_distribution = [{"band": k, "count": v} for k, v in dist.items()]

    return {
        "summary": {
            "total_courses": len(courses),
            "total_assessments": len(assessments),
            "total_enrolled_students": len(student_map),
            "total_attempts": total_attempts,
            "avg_score": avg_score,
            "pass_rate": pass_rate,
        },
        "topic_performance": topic_performance,
        "score_distribution": score_distribution,
        "enrolled_students": list(student_map.values()),
        "student_results": student_results,
    }
