import sys
from sqlalchemy.orm import Session

from app.database import SessionLocal, Base, engine
from app.models import (
    User,
    UserRole,
    Course,
    Topic,
    LearningMaterial,
    Question,
    Assessment,
    AssessmentAttempt,
    LearningRecommendation,
)
from app.auth import hash_password
from app.btech_catalog import BTECH_COURSES


INDIAN_INSTRUCTORS = [
    ("Prof. Rajesh Sharma", "instructor@digitit.edu", "FAC-100", "Computer Science & Engineering", "Professor"),
    ("Dr. Rajeshwari Iyer", "rajeshwari.iyer@digitit.edu", "FAC-101", "Computer Science & Engineering", "Professor"),
    ("Prof. Siddharth Kulkarni", "siddharth.kulkarni@digitit.edu", "FAC-102", "Computer Science & Engineering", "Associate Professor"),
    ("Dr. Ananya Deshmukh", "ananya.deshmukh@digitit.edu", "FAC-103", "Information Technology", "Professor"),
    ("Prof. Vikramaditya Rao", "vikramaditya.rao@digitit.edu", "FAC-104", "Computer Science & Engineering", "Associate Professor"),
    ("Dr. Kavita Subramanian", "kavita.subramanian@digitit.edu", "FAC-105", "Software Systems", "Professor"),
    ("Prof. Arjun Chatterjee", "arjun.chatterjee@digitit.edu", "FAC-106", "AI & Data Science", "Associate Professor"),
    ("Dr. Meenakshi Menon", "meenakshi.menon@digitit.edu", "FAC-107", "Cloud & Distributed Systems", "Professor"),
    ("Prof. Karthikeya Reddy", "karthikeya.reddy@digitit.edu", "FAC-108", "Cybersecurity", "Assistant Professor"),
    ("Dr. Sneha Joshi", "sneha.joshi@digitit.edu", "FAC-109", "Theoretical CS", "Associate Professor"),
    ("Prof. Rohan Malhotra", "rohan.malhotra@digitit.edu", "FAC-110", "Electronics & Computer Engg", "Assistant Professor"),
    ("Dr. Deepika Verma", "deepika.verma@digitit.edu", "FAC-111", "Computer Science & Engineering", "Professor"),
    ("Prof. Aditya Narayanan", "aditya.narayanan@digitit.edu", "FAC-112", "AI & Machine Learning", "Assistant Professor"),
]


def _ensure_indian_instructors(db: Session):
    instructors = []
    default_pw = hash_password("Instructor@123")
    for name, email, code, branch, section in INDIAN_INSTRUCTORS:
        u = db.query(User).filter(User.email == email).first()
        if not u:
            u = User(
                name=name,
                email=email,
                password_hash=default_pw,
                role=UserRole.instructor,
                user_code=code,
                branch=branch,
                section=section,
                is_active=True,
            )
            db.add(u)
            db.flush()
        instructors.append(u)
    db.commit()
    return instructors


def _expand_material_body(course_title: str, topic_name: str, topic_desc: str, base_text: str) -> str:
    """Expands material content into a comprehensive 2-3 page study guide for PDF/DOC export."""
    return (
        f"{base_text}\n\n"
        f"5. IN-DEPTH CONCEPTUAL BREAKDOWN: {topic_name.upper()}\n"
        f"In {course_title}, {topic_name} ({topic_desc}) forms a foundational pillar for both academic examinations "
        f"and production system design. Mastery requires understanding not only the formal definitions above, "
        f"but also the operational tradeoffs, boundary conditions, and failure modes encountered in real-world engineering.\n\n"
        f"Key Engineering Tradeoffs & Design Considerations:\n"
        f"* Correctness vs. Performance: Always verify invariants before optimizing hot paths.\n"
        f"* Space vs. Time Complexity: Caching, indexing, and auxiliary structures trade memory for faster lookups.\n"
        f"* Scalability & Fault Tolerance: Design components to handle skewed workloads, concurrency, and partial failures.\n\n"
        f"6. SYSTEMATIC PROBLEM-SOLVING WORKFLOW\n"
        f"  [Step 1: Identify Constraints & Inputs]\n"
        f"           |\n"
        f"           v\n"
        f"  [Step 2: Map Problem to Core {topic_name} Model]\n"
        f"           |\n"
        f"           v\n"
        f"  [Step 3: Verify Edge Cases (Null/Empty, Boundary Values, Scale)]\n"
        f"           |\n"
        f"           v\n"
        f"  [Step 4: Analyze Complexity & Validate Output]\n\n"
        f"7. COMMON EXAM & INTERVIEW PITFALLS\n"
        f"* Confusing worst-case guarantees with average-case behavior.\n"
        f"* Overlooking edge cases such as duplicate keys, empty inputs, or concurrent state mutations.\n"
        f"* Skipping dry-run verification on small hand-crafted examples before finalizing a solution.\n\n"
        f"8. SUMMARY CHECKLIST FOR TOPIC COMPLETION\n"
        f"[ ] Can you define every core term in {topic_name} without notes?\n"
        f"[ ] Can you trace the flowchart / state diagram step-by-step on a sample input?\n"
        f"[ ] Can you solve a medium-difficulty problem under timed exam conditions?\n"
        f"Once ready, click 'Mark Topic Complete & Take Quick Practice Quiz' to test your understanding."
    )


def _upsert_btech_catalog(db: Session):
    instructors = _ensure_indian_instructors(db)
    added_courses = 0
    added_topics = 0
    updated_materials = 0

    for idx, c_data in enumerate(BTECH_COURSES):
        # Assign a single unique Indian instructor to each course
        inst = instructors[idx % len(instructors)]
        course = db.query(Course).filter(Course.code == c_data["code"]).first()
        if not course:
            course = Course(
                code=c_data["code"],
                title=c_data["title"],
                description=c_data["description"],
                instructor_id=inst.id,
            )
            db.add(course)
            db.flush()
            added_courses += 1
        else:
            course.title = c_data["title"]
            course.description = c_data["description"]
            course.instructor_id = inst.id

        for t_data in c_data["topics"]:
            topic = (
                db.query(Topic)
                .filter(Topic.course_id == course.id, Topic.name == t_data["name"])
                .first()
            )
            if not topic:
                topic = Topic(
                    course_id=course.id,
                    name=t_data["name"],
                    description=t_data["description"],
                )
                db.add(topic)
                db.flush()
                added_topics += 1

            full_text = _expand_material_body(
                c_data["title"], t_data["name"], t_data["description"], t_data["material_text"]
            )
            mat = (
                db.query(LearningMaterial)
                .filter(
                    LearningMaterial.course_id == course.id,
                    LearningMaterial.topic_id == topic.id,
                    LearningMaterial.title == t_data["material_title"],
                )
                .first()
            )
            if not mat:
                db.add(
                    LearningMaterial(
                        course_id=course.id,
                        topic_id=topic.id,
                        title=t_data["material_title"],
                        content_type="pdf",
                        content_text=full_text,
                        uploaded_by=inst.id,
                    )
                )
                updated_materials += 1
            else:
                mat.content_text = full_text
                mat.content_type = "pdf"
                mat.uploaded_by = inst.id
                updated_materials += 1

    # Ensure any extra courses also have a single unique Indian instructor
    all_courses = db.query(Course).order_by(Course.id.asc()).all()
    for i, c in enumerate(all_courses):
        if c.code not in {x["code"] for x in BTECH_COURSES}:
            c.instructor_id = instructors[(len(BTECH_COURSES) + i) % len(instructors)].id

    db.commit()
    print(
        f"B.Tech catalog synced with 1 Indian instructor per course: "
        f"+{added_courses} courses, +{added_topics} topics, {updated_materials} detailed 2-3 page materials."
    )


def seed_database(reset_questions: bool = False, btech_only: bool = False):
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        if reset_questions:
            db.query(LearningRecommendation).delete()
            db.query(AssessmentAttempt).delete()
            db.query(Assessment).delete()
            db.query(Question).delete()
            db.commit()
            print("Cleared all predefined questions and assessments.")

        if db.query(User).count() == 0:
            admin = User(
                name="Dr. Arundhati Rao",
                email="admin@digitit.edu",
                password_hash=hash_password("Admin@123"),
                role=UserRole.admin,
                user_code="ADM-001",
                branch="Academic Administration",
                section="Dean's Office",
                is_active=True,
            )
            inst1 = User(
                name="Prof. Rajesh Sharma",
                email="instructor@digitit.edu",
                password_hash=hash_password("Instructor@123"),
                role=UserRole.instructor,
                user_code="FAC-100",
                branch="Computer Science & Engineering",
                section="Professor",
                is_active=True,
            )
            stu1 = User(
                name="Aarav Sharma",
                email="student@digitit.edu",
                password_hash=hash_password("Student@123"),
                role=UserRole.student,
                user_code="STU-2026-001",
                roll_number="2026CS001",
                branch="Computer Science & Engineering",
                section="Section A",
                is_active=True,
            )
            stu2 = User(
                name="Maya Patel",
                email="maya.patel@digitit.edu",
                password_hash=hash_password("Student@123"),
                role=UserRole.student,
                user_code="STU-2026-002",
                roll_number="2026CS002",
                branch="Computer Science & Engineering",
                section="Section A",
                is_active=True,
            )
            db.add_all([admin, inst1, stu1, stu2])
            db.commit()
            print("Seeded default Admin, Instructor, and Students.")

        _upsert_btech_catalog(db)
    finally:
        db.close()


if __name__ == "__main__":
    reset_flag = "--reset-questions" in sys.argv
    btech_flag = "--btech" in sys.argv
    seed_database(reset_questions=reset_flag, btech_only=btech_flag)
