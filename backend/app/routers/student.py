import json
import random
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    User,
    Course,
    Topic,
    Enrollment,
    LearningMaterial,
    Question,
    QuestionStatus,
    DifficultyLevel,
    Assessment,
    AssessmentAttempt,
    AttemptAnswer,
    AttemptStatus,
    LearningRecommendation,
)
from app.schemas import SaveAnswerRequest
from app.auth import require_student
from app.services.ai_service import generate_learning_recommendation, evaluate_attempt_with_ai, generate_mcq_questions
from app.services.doc_service import build_material_pdf, build_material_doc

router = APIRouter(prefix="/api/student", tags=["Student"])


def _enrolled_course_ids(db: Session, student_id: int):
    return [e.course_id for e in db.query(Enrollment).filter(Enrollment.student_id == student_id).all()]


def _finalize_attempt(db: Session, attempt: AssessmentAttempt, student: User, timed_out: bool = False):
    assessment = attempt.assessment
    marks_per_q = assessment.marks_per_question or 1
    answers_list = attempt.answers

    total_marks = 0
    earned_marks = 0
    topic_buckets = {}

    for ans in answers_list:
        q = ans.question
        if not q:
            continue
        total_marks += marks_per_q
        is_correct = False
        if ans.selected_option:
            is_correct = ans.selected_option.upper() == q.correct_option.upper()
        ans.is_correct = is_correct

        if is_correct:
            earned_marks += marks_per_q

        if q.topic_id:
            if q.topic_id not in topic_buckets:
                topic_buckets[q.topic_id] = {"topic": q.topic, "correct": 0, "total": 0}
            topic_buckets[q.topic_id]["total"] += 1
            if is_correct:
                topic_buckets[q.topic_id]["correct"] += 1

    percentage = round((earned_marks / total_marks) * 100, 2) if total_marks > 0 else 0.0
    attempt.score = earned_marks
    attempt.total_marks = total_marks
    attempt.percentage = percentage
    attempt.passed = percentage >= assessment.passing_marks
    attempt.submitted_at = datetime.utcnow()
    attempt.status = AttemptStatus.timed_out if timed_out else AttemptStatus.submitted

    missed_topics = []
    # Business rule: Students scoring below 50% in a topic receive relevant learning recommendations
    for tid, bucket in topic_buckets.items():
        topic_pct = round((bucket["correct"] / bucket["total"]) * 100, 1) if bucket["total"] else 0.0
        if topic_pct < 50.0:
            if bucket["topic"]:
                missed_topics.append(bucket["topic"].name)
            material = (
                db.query(LearningMaterial)
                .filter(LearningMaterial.course_id == assessment.course_id, LearningMaterial.topic_id == tid)
                .first()
            )
            if not material:
                material = (
                    db.query(LearningMaterial)
                    .filter(LearningMaterial.course_id == assessment.course_id)
                    .first()
                )
            rec_ai = generate_learning_recommendation(
                student_name=student.name,
                course_title=assessment.course.title if assessment.course else "",
                topic_name=bucket["topic"].name if bucket["topic"] else "Topic",
                score_percentage=topic_pct,
                material_title=material.title if material else None,
            )
            existing_rec = (
                db.query(LearningRecommendation)
                .filter(LearningRecommendation.student_id == student.id, LearningRecommendation.topic_id == tid)
                .first()
            )
            if existing_rec:
                existing_rec.score_percentage = topic_pct
                existing_rec.recommendation_text = rec_ai["recommendation_text"]
                existing_rec.resource_material_id = material.id if material else None
                existing_rec.generated_by_ai = rec_ai["generated_by_ai"]
                existing_rec.created_at = datetime.utcnow()
            else:
                db.add(
                    LearningRecommendation(
                        student_id=student.id,
                        course_id=assessment.course_id,
                        topic_id=tid,
                        score_percentage=topic_pct,
                        recommendation_text=rec_ai["recommendation_text"],
                        resource_material_id=material.id if material else None,
                        generated_by_ai=rec_ai["generated_by_ai"],
                    )
                )

    attempt.ai_feedback = evaluate_attempt_with_ai(
        student_name=student.name,
        assessment_title=assessment.title,
        course_title=assessment.course.title if assessment.course else "",
        score=earned_marks,
        total_marks=total_marks,
        percentage=percentage,
        passed=attempt.passed,
        missed_topics=missed_topics,
    )

    db.commit()
    db.refresh(attempt)
    return attempt


@router.get("/catalog")
def list_course_catalog(db: Session = Depends(get_db), current_user: User = Depends(require_student)):
    enrolled_ids = set(_enrolled_course_ids(db, current_user.id))
    courses = db.query(Course).order_by(Course.created_at.desc()).all()
    return [
        {
            "id": c.id,
            "code": c.code,
            "title": c.title,
            "description": c.description,
            "instructor_name": c.instructor.name if c.instructor else "TBA",
            "topics_count": len(c.topics),
            "materials_count": len(c.materials),
            "enrolled_count": len(c.enrollments),
            "is_enrolled": c.id in enrolled_ids,
        }
        for c in courses
    ]


@router.post("/enroll/{course_id}")
def self_enroll_course(course_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_student)):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    existing = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == current_user.id, Enrollment.course_id == course_id)
        .first()
    )
    if existing:
        return {"message": "Already enrolled", "course_id": course_id}
    db.add(Enrollment(student_id=current_user.id, course_id=course_id))
    db.commit()
    return {"message": f"Enrolled in {course.title}", "course_id": course_id}


@router.delete("/enroll/{course_id}")
def self_unenroll_course(course_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_student)):
    existing = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == current_user.id, Enrollment.course_id == course_id)
        .first()
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    db.delete(existing)
    db.commit()
    return {"message": "Unenrolled from course", "course_id": course_id}


@router.get("/courses")
def list_enrolled_courses(db: Session = Depends(get_db), current_user: User = Depends(require_student)):
    enrolled_ids = _enrolled_course_ids(db, current_user.id)
    if not enrolled_ids:
        return []
    courses = db.query(Course).filter(Course.id.in_(enrolled_ids)).all()
    return [
        {
            "id": c.id,
            "code": c.code,
            "title": c.title,
            "description": c.description,
            "instructor_name": c.instructor.name if c.instructor else "TBA",
            "materials_count": len(c.materials),
            "assessments_count": len([a for a in c.assessments if a.is_published]),
        }
        for c in courses
    ]


@router.get("/materials")
def list_course_materials(
    course_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    enrolled_ids = _enrolled_course_ids(db, current_user.id)
    if not enrolled_ids:
        return []
    if course_id and course_id not in enrolled_ids:
        raise HTTPException(status_code=403, detail="Access denied: you are not enrolled in this course")

    query = db.query(LearningMaterial).filter(LearningMaterial.course_id.in_(enrolled_ids))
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
            "course_title": m.course.title if m.course else "",
            "topic_id": m.topic_id,
            "topic_name": m.topic.name if m.topic else "General",
            "title": m.title,
            "content_type": m.content_type,
            "content_text": m.content_text,
            "file_url": m.file_url,
            "created_at": m.created_at,
        }
        for m in materials
    ]


@router.get("/materials/{material_id}/download")
def download_student_material(
    material_id: int,
    format: str = Query("pdf", pattern="^(pdf|doc)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    mat = db.query(LearningMaterial).filter(LearningMaterial.id == material_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="Material not found")

    enrolled_ids = _enrolled_course_ids(db, current_user.id)
    if mat.course_id not in enrolled_ids:
        raise HTTPException(status_code=403, detail="Access denied: you are not enrolled in this course")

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


@router.get("/topics/{topic_id}/practice-quiz")
def get_topic_practice_quiz(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    enrolled_ids = _enrolled_course_ids(db, current_user.id)
    if topic.course_id not in enrolled_ids:
        raise HTTPException(status_code=403, detail="Access denied: you are not enrolled in this course")

    mat = (
        db.query(LearningMaterial)
        .filter(LearningMaterial.course_id == topic.course_id, LearningMaterial.topic_id == topic.id)
        .first()
    )
    res = generate_mcq_questions(
        course_title=topic.course.title if topic.course else "Course",
        topic_name=topic.name,
        difficulty="medium",
        count=3,
        material_text=mat.content_text if mat else None,
    )
    return {
        "topic_id": topic.id,
        "topic_name": topic.name,
        "questions": res["questions"],
    }


@router.get("/assessments")
def list_available_assessments(
    course_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    enrolled_ids = _enrolled_course_ids(db, current_user.id)
    if not enrolled_ids:
        return []
    if course_id and course_id not in enrolled_ids:
        raise HTTPException(status_code=403, detail="Access denied: you are not enrolled in this course")

    query = db.query(Assessment).filter(
        Assessment.course_id.in_(enrolled_ids),
        Assessment.is_published == True,
    )
    if course_id:
        query = query.filter(Assessment.course_id == course_id)

    assessments = query.order_by(Assessment.created_at.desc()).all()
    result = []
    now = datetime.utcnow()
    for a in assessments:
        attempt = (
            db.query(AssessmentAttempt)
            .filter(AssessmentAttempt.assessment_id == a.id, AssessmentAttempt.student_id == current_user.id)
            .first()
        )
        attempt_status = "not_started"
        remaining_seconds = None
        score_info = None

        if attempt:
            if attempt.status == AttemptStatus.in_progress and now >= attempt.expires_at:
                _finalize_attempt(db, attempt, current_user, timed_out=True)
            attempt_status = attempt.status.value
            if attempt.status == AttemptStatus.in_progress:
                remaining_seconds = max(0, int((attempt.expires_at - now).total_seconds()))
            elif a.results_released:
                score_info = {
                    "score": attempt.score,
                    "total_marks": attempt.total_marks,
                    "percentage": round(attempt.percentage, 1),
                    "passed": attempt.passed,
                }

        availability_status = "open"
        if a.is_revoked:
            availability_status = "revoked"
        elif a.scheduled_start and now < a.scheduled_start:
            availability_status = "upcoming"
        elif a.deadline_at and now > a.deadline_at:
            availability_status = "closed"

        result.append(
            {
                "id": a.id,
                "course_id": a.course_id,
                "course_title": a.course.title if a.course else "",
                "title": a.title,
                "description": a.description,
                "duration_minutes": a.duration_minutes,
                "passing_marks": a.passing_marks,
                "total_marks": a.total_marks,
                "question_count": a.question_count or len(a.assessment_questions),
                "results_released": a.results_released,
                "is_revoked": a.is_revoked,
                "revoke_reason": a.revoke_reason,
                "scheduled_start": a.scheduled_start,
                "deadline_at": a.deadline_at,
                "availability_status": availability_status,
                "attempt_status": attempt_status,
                "remaining_seconds": remaining_seconds,
                "score_info": score_info,
            }
        )
    return result


@router.post("/assessments/{assessment_id}/start")
def start_or_resume_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id, Assessment.is_published == True).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Published assessment not found")
    if assessment.is_revoked:
        raise HTTPException(
            status_code=403,
            detail=assessment.revoke_reason or "This assessment has been revoked by the instructor and will be rescheduled.",
        )

    enrolled_ids = _enrolled_course_ids(db, current_user.id)
    if assessment.course_id not in enrolled_ids:
        raise HTTPException(status_code=403, detail="Access denied: you are not enrolled in this course")

    now = datetime.utcnow()
    attempt = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.assessment_id == assessment.id, AssessmentAttempt.student_id == current_user.id)
        .first()
    )

    if attempt:
        if attempt.status != AttemptStatus.in_progress:
            raise HTTPException(status_code=400, detail="Duplicate submission prevented: you have already completed this assessment")
        if now >= attempt.expires_at:
            _finalize_attempt(db, attempt, current_user, timed_out=True)
            raise HTTPException(status_code=400, detail="Assessment time has expired and your attempt was auto-submitted")
    else:
        if assessment.scheduled_start and now < assessment.scheduled_start:
            raise HTTPException(
                status_code=403,
                detail=f"This assessment is scheduled to open on {assessment.scheduled_start.strftime('%Y-%m-%d %H:%M UTC')}",
            )
        if assessment.deadline_at and now > assessment.deadline_at:
            raise HTTPException(status_code=403, detail="Submission deadline for this assessment has passed")

        calc_expires = now + timedelta(minutes=assessment.duration_minutes)
        if assessment.deadline_at and assessment.deadline_at < calc_expires:
            calc_expires = assessment.deadline_at

        attempt = AssessmentAttempt(
            assessment_id=assessment.id,
            student_id=current_user.id,
            started_at=now,
            expires_at=calc_expires,
            status=AttemptStatus.in_progress,
            total_marks=assessment.total_marks,
        )
        db.add(attempt)
        db.commit()
        db.refresh(attempt)

    # Assign per-student randomized questions if not yet assigned
    if not attempt.answers:
        pool = []
        if assessment.topic_ids_json:
            topic_ids = json.loads(assessment.topic_ids_json)
            q_query = db.query(Question).filter(
                Question.course_id == assessment.course_id,
                Question.topic_id.in_(topic_ids),
                Question.status == QuestionStatus.approved,
            )
            if assessment.difficulty and assessment.difficulty != "mixed":
                q_query = q_query.filter(Question.difficulty == DifficultyLevel(assessment.difficulty))
            pool = q_query.all()

        if not pool:
            pool = [aq.question for aq in assessment.assessment_questions if aq.question]

        target_count = assessment.question_count or len(pool)
        random.shuffle(pool)
        chosen = pool[:target_count]
        for q in chosen:
            db.add(AttemptAnswer(attempt_id=attempt.id, question_id=q.id, selected_option=None, is_correct=False))
        db.commit()
        db.refresh(attempt)

    remaining_seconds = max(0, int((attempt.expires_at - now).total_seconds()))
    marks_per_q = assessment.marks_per_question or 1

    # Never expose correct_option or explanation while taking the assessment
    questions_payload = [
        {
            "id": ans.question.id,
            "question_text": ans.question.question_text,
            "option_a": ans.question.option_a,
            "option_b": ans.question.option_b,
            "option_c": ans.question.option_c,
            "option_d": ans.question.option_d,
            "marks": marks_per_q,
            "topic_name": ans.question.topic.name if ans.question.topic else None,
            "selected_option": ans.selected_option,
        }
        for ans in attempt.answers
        if ans.question
    ]

    return {
        "attempt_id": attempt.id,
        "assessment_id": assessment.id,
        "title": assessment.title,
        "duration_minutes": assessment.duration_minutes,
        "expires_at": attempt.expires_at.isoformat() + "Z",
        "remaining_seconds": remaining_seconds,
        "questions": questions_payload,
    }


@router.post("/assessments/{assessment_id}/answer")
def save_answer(
    assessment_id: int,
    payload: SaveAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    attempt = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.assessment_id == assessment_id, AssessmentAttempt.student_id == current_user.id)
        .first()
    )
    if not attempt or attempt.status != AttemptStatus.in_progress:
        raise HTTPException(status_code=400, detail="No active in-progress attempt found")

    if datetime.utcnow() >= attempt.expires_at:
        _finalize_attempt(db, attempt, current_user, timed_out=True)
        raise HTTPException(status_code=400, detail="Time expired; assessment was auto-submitted")

    ans = (
        db.query(AttemptAnswer)
        .filter(AttemptAnswer.attempt_id == attempt.id, AttemptAnswer.question_id == payload.question_id)
        .first()
    )
    if ans:
        ans.selected_option = payload.selected_option
    else:
        db.add(AttemptAnswer(attempt_id=attempt.id, question_id=payload.question_id, selected_option=payload.selected_option))
    db.commit()
    return {"saved": True}


@router.post("/assessments/{assessment_id}/submit")
def submit_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    attempt = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.assessment_id == assessment_id, AssessmentAttempt.student_id == current_user.id)
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    if attempt.status != AttemptStatus.in_progress:
        raise HTTPException(status_code=400, detail="Duplicate submission prevented: assessment already submitted")

    timed_out = datetime.utcnow() > attempt.expires_at + timedelta(seconds=5)
    _finalize_attempt(db, attempt, current_user, timed_out=timed_out)

    return {
        "attempt_id": attempt.id,
        "status": attempt.status.value,
        "results_released": attempt.assessment.results_released,
        "message": (
            "Assessment submitted successfully."
            if attempt.assessment.results_released
            else "Assessment submitted. Correct answers and scores will be visible once the instructor releases results."
        ),
    }


@router.get("/assessments/{assessment_id}/result")
def get_assessment_result(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    attempt = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.assessment_id == assessment_id, AssessmentAttempt.student_id == current_user.id)
        .first()
    )
    if not attempt or attempt.status == AttemptStatus.in_progress:
        raise HTTPException(status_code=404, detail="Completed attempt not found")

    assessment = attempt.assessment
    # Business rule: Correct answers must remain hidden until results are released
    if not assessment.results_released:
        return {
            "assessment_id": assessment.id,
            "title": assessment.title,
            "course_title": assessment.course.title if assessment.course else "",
            "results_released": False,
            "status": attempt.status.value,
            "submitted_at": attempt.submitted_at,
            "message": "Results have not been released by the instructor yet. Correct answers remain hidden.",
            "questions": [],
        }

    questions_review = []
    for ans in attempt.answers:
        q = ans.question
        if not q:
            continue
        questions_review.append(
            {
                "id": q.id,
                "question_text": q.question_text,
                "option_a": q.option_a,
                "option_b": q.option_b,
                "option_c": q.option_c,
                "option_d": q.option_d,
                "selected_option": ans.selected_option,
                "correct_option": q.correct_option,
                "is_correct": ans.is_correct,
                "explanation": q.explanation,
                "topic_name": q.topic.name if q.topic else None,
            }
        )

    return {
        "assessment_id": assessment.id,
        "title": assessment.title,
        "course_title": assessment.course.title if assessment.course else "",
        "results_released": True,
        "status": attempt.status.value,
        "submitted_at": attempt.submitted_at,
        "score": attempt.score,
        "total_marks": attempt.total_marks,
        "percentage": round(attempt.percentage, 1),
        "passing_marks": assessment.passing_marks,
        "passed": attempt.passed,
        "ai_feedback": attempt.ai_feedback,
        "questions": questions_review,
    }


@router.get("/analytics")
def get_student_analytics(db: Session = Depends(get_db), current_user: User = Depends(require_student)):
    enrolled_ids = _enrolled_course_ids(db, current_user.id)
    attempts = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.student_id == current_user.id,
            AssessmentAttempt.status.in_([AttemptStatus.submitted, AttemptStatus.timed_out]),
        )
        .all()
    )
    released_attempts = [a for a in attempts if a.assessment and a.assessment.results_released]
    avg_percentage = (
        round(sum(a.percentage for a in released_attempts) / len(released_attempts), 1)
        if released_attempts
        else 0.0
    )
    passed_count = sum(1 for a in released_attempts if a.passed)

    # Topic-wise performance from actual DB records (only for released assessments)
    topic_map = {}
    for a in released_attempts:
        for ans in a.answers:
            q = ans.question
            if not q or not q.topic:
                continue
            tid = q.topic.id
            if tid not in topic_map:
                topic_map[tid] = {
                    "topic_id": tid,
                    "topic_name": q.topic.name,
                    "course_title": q.course.title if q.course else "",
                    "correct": 0,
                    "total": 0,
                }
            topic_map[tid]["total"] += 1
            if ans.is_correct:
                topic_map[tid]["correct"] += 1

    topic_performance = []
    for t in topic_map.values():
        pct = round((t["correct"] / t["total"]) * 100, 1) if t["total"] else 0.0
        topic_performance.append({**t, "percentage": pct, "needs_improvement": pct < 50.0})

    return {
        "summary": {
            "enrolled_courses": len(enrolled_ids),
            "completed_assessments": len(attempts),
            "released_results": len(released_attempts),
            "average_percentage": avg_percentage,
            "passed_assessments": passed_count,
        },
        "topic_performance": topic_performance,
    }


@router.get("/recommendations")
def get_recommendations(db: Session = Depends(get_db), current_user: User = Depends(require_student)):
    recs = (
        db.query(LearningRecommendation)
        .filter(LearningRecommendation.student_id == current_user.id)
        .order_by(LearningRecommendation.score_percentage.asc())
        .all()
    )
    return [
        {
            "id": r.id,
            "course_id": r.course_id,
            "course_title": r.course.title if r.course else "",
            "topic_id": r.topic_id,
            "topic_name": r.topic.name if r.topic else "",
            "score_percentage": round(r.score_percentage, 1),
            "recommendation_text": r.recommendation_text,
            "generated_by_ai": r.generated_by_ai,
            "resource": {
                "id": r.resource_material.id,
                "title": r.resource_material.title,
                "content_type": r.resource_material.content_type,
                "file_url": r.resource_material.file_url,
            }
            if r.resource_material
            else None,
            "created_at": r.created_at,
        }
        for r in recs
    ]
