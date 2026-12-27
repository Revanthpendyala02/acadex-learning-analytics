import json
import logging
import random
from typing import List, Dict, Any, Optional
from google import genai
from google.genai import types
from app.config import settings

logger = logging.getLogger(__name__)


def is_gemini_configured() -> bool:
    return bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY.strip() and settings.GEMINI_API_KEY != "your-gemini-api-key-here")


def _get_client() -> Optional[genai.Client]:
    if not is_gemini_configured():
        return None
    return genai.Client(api_key=settings.GEMINI_API_KEY.strip())


def _smart_dynamic_drafts(
    course_title: str,
    topic_name: str,
    difficulty: str,
    count: int,
    material_text: Optional[str] = None,
) -> List[Dict[str, str]]:
    """Generates varied, topic-aware draft MCQs when GEMINI_API_KEY is not yet configured."""
    snippets = []
    if material_text:
        sentences = [s.strip() for s in material_text.replace("\n", " ").split(".") if len(s.strip()) > 20]
        snippets = sentences[:count]

    templates = [
        {
            "q": f"In {course_title}, what is the primary objective of applying {topic_name}?",
            "a": f"To enforce structural correctness, reliability, and predictable behavior in {topic_name}.",
            "b": f"To eliminate all validation checks and bypass {course_title} standards.",
            "c": f"To replace core {course_title} architecture with unverified heuristics.",
            "d": "To increase coupling without measurable performance gains.",
            "ans": "A",
            "exp": f"{topic_name} is designed to improve correctness, maintainability, and predictability in {course_title}.",
        },
        {
            "q": f"Which scenario best demonstrates a common pitfall when implementing {topic_name} at a {difficulty} level?",
            "a": "Documenting edge cases before deployment.",
            "b": f"Ignoring foundational constraints and edge-case invariants of {topic_name}.",
            "c": "Validating inputs against expected schemas.",
            "d": "Using automated tests to verify expected outputs.",
            "ans": "B",
            "exp": f"Neglecting foundational constraints in {topic_name} leads to subtle logic and data integrity issues.",
        },
        {
            "q": f"When evaluating a solution in {topic_name}, which criterion carries the highest priority?",
            "a": "Visual formatting over logical accuracy.",
            "b": "Hardcoding test-case outputs.",
            "c": f"Alignment with {topic_name} principles, edge-case handling, and efficiency.",
            "d": "Minimizing code readability.",
            "ans": "C",
            "exp": f"Sound {topic_name} solutions balance correctness, edge-case resilience, and efficiency.",
        },
        {
            "q": f"How does {topic_name} contribute to overall system quality in {course_title}?",
            "a": "It prevents scaling beyond single-user prototypes.",
            "b": "It removes the need for any performance monitoring.",
            "c": "It introduces deliberate non-determinism into outputs.",
            "d": f"It establishes clear abstractions and verifiable guarantees across {course_title} workflows.",
            "ans": "D",
            "exp": f"{topic_name} provides structured abstractions and guarantees that scale reliably.",
        },
        {
            "q": f"Which approach is recommended when debugging an issue related to {topic_name}?",
            "a": f"Isolate the failing invariant, inspect {topic_name} state transitions, and verify against requirements.",
            "b": "Disable error logging and retry blindly.",
            "c": "Skip unit verification and deploy directly.",
            "d": "Assume all inputs are well-formed.",
            "ans": "A",
            "exp": f"Systematic isolation of state transitions and invariants is the most reliable debugging strategy for {topic_name}.",
        },
    ]

    results: List[Dict[str, str]] = []
    for i in range(count):
        if i < len(snippets):
            fact = snippets[i]
            results.append(
                {
                    "question_text": f"[{difficulty.title()}] Based on the {topic_name} study material: Which statement accurately reflects '{fact[:110]}...'?",
                    "option_a": f"{fact}.",
                    "option_b": f"The opposite of {topic_name} principles applies in {course_title}.",
                    "option_c": f"{topic_name} explicitly prohibits this behavior.",
                    "option_d": "None of the above statements are accurate.",
                    "correct_option": "A",
                    "explanation": f"Directly supported by the uploaded {topic_name} learning material.",
                }
            )
        else:
            tpl = templates[i % len(templates)]
            results.append(
                {
                    "question_text": f"[{difficulty.title()}] {tpl['q']}",
                    "option_a": tpl["a"],
                    "option_b": tpl["b"],
                    "option_c": tpl["c"],
                    "option_d": tpl["d"],
                    "correct_option": tpl["ans"],
                    "explanation": tpl["exp"],
                }
            )
    return results


def generate_mcq_questions(
    course_title: str,
    topic_name: str,
    difficulty: str,
    count: int,
    material_text: Optional[str] = None,
    custom_prompt: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Calls Google Gemini API to generate structured MCQ questions.
    Falls back to dynamic topic/material-aware drafts if GEMINI_API_KEY is not configured.
    """
    client = _get_client()
    context_block = ""
    if material_text:
        trimmed = material_text[:4000]
        context_block += f"\nReference Learning Material:\n\"\"\"\n{trimmed}\n\"\"\"\n"
    if custom_prompt:
        context_block += f"\nAdditional Instructor Instructions: {custom_prompt}\n"

    prompt = (
        f"You are an expert university instructor creating multiple-choice assessment questions.\n"
        f"Course: {course_title}\n"
        f"Topic: {topic_name}\n"
        f"Difficulty: {difficulty}\n"
        f"Number of questions to generate: {count}\n"
        f"{context_block}\n"
        f"Generate exactly {count} high-quality, unambiguous MCQ questions.\n"
        f"Return ONLY a valid JSON array where each item has keys:\n"
        f'  "question_text" (string),\n'
        f'  "option_a" (string),\n'
        f'  "option_b" (string),\n'
        f'  "option_c" (string),\n'
        f'  "option_d" (string),\n'
        f'  "correct_option" (one of "A", "B", "C", "D"),\n'
        f'  "explanation" (concise 1-2 sentence explanation of why the answer is correct).\n'
    )

    if client is not None:
        try:
            response = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.4,
                ),
            )
            raw_text = (response.text or "").strip()
            parsed = json.loads(raw_text)
            if isinstance(parsed, dict) and "questions" in parsed:
                parsed = parsed["questions"]
            if isinstance(parsed, list) and len(parsed) > 0:
                normalized = []
                for q in parsed[:count]:
                    opt = str(q.get("correct_option", "A")).strip().upper()
                    if opt not in {"A", "B", "C", "D"}:
                        opt = "A"
                    normalized.append(
                        {
                            "question_text": str(q.get("question_text", "")).strip(),
                            "option_a": str(q.get("option_a", "")).strip(),
                            "option_b": str(q.get("option_b", "")).strip(),
                            "option_c": str(q.get("option_c", "")).strip(),
                            "option_d": str(q.get("option_d", "")).strip(),
                            "correct_option": opt,
                            "explanation": str(q.get("explanation", "")).strip(),
                        }
                    )
                return {
                    "questions": normalized,
                    "ai_used": True,
                    "model": settings.GEMINI_MODEL,
                    "note": None,
                }
        except Exception as exc:
            logger.warning("Gemini API generation failed, using dynamic draft fallback: %s", exc)
            note_msg = f"Gemini API error ({exc}); generated dynamic draft questions instead."
    else:
        note_msg = "GEMINI_API_KEY is not set in backend/.env; generated dynamic draft questions. Add your Gemini key for live AI generation."

    return {
        "questions": _smart_dynamic_drafts(course_title, topic_name, difficulty, count, material_text),
        "ai_used": False,
        "model": "dynamic-draft-engine",
        "note": note_msg,
    }


def evaluate_attempt_with_ai(
    student_name: str,
    assessment_title: str,
    course_title: str,
    score: int,
    total_marks: int,
    percentage: float,
    passed: bool,
    missed_topics: List[str],
) -> str:
    """
    Uses Gemini AI to generate a concise, constructive overall assessment evaluation
    stored on the attempt and hidden until the instructor publishes results.
    """
    client = _get_client()
    if client is not None:
        try:
            weak_str = ", ".join(missed_topics) if missed_topics else "None (strong across all topics)"
            prompt = (
                f"You are an AI academic evaluator grading an assessment.\n"
                f"Student: {student_name}\n"
                f"Course: {course_title}\n"
                f"Assessment: {assessment_title}\n"
                f"Score: {score}/{total_marks} ({percentage:.1f}%)\n"
                f"Status: {'Passed' if passed else 'Needs Improvement'}\n"
                f"Topics needing attention: {weak_str}\n\n"
                f"Write a concise 2-3 sentence constructive evaluation summarizing the student's performance and next steps."
            )
            response = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(temperature=0.5),
            )
            text = (response.text or "").strip()
            if text:
                return text
        except Exception as exc:
            logger.warning("Gemini AI attempt evaluation fallback: %s", exc)

    return (
        f"AI Evaluation: {student_name} scored {score}/{total_marks} ({percentage:.1f}%). "
        + (f"Focus on reviewing: {', '.join(missed_topics)}." if missed_topics else "Strong mastery across all tested topics.")
    )


def generate_learning_recommendation(
    student_name: str,
    course_title: str,
    topic_name: str,
    score_percentage: float,
    material_title: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Generates a personalized learning recommendation for a student scoring below 50% in a topic.
    """
    material_hint = f' Review the course material "{material_title}".' if material_title else ""
    client = _get_client()
    if client is not None:
        try:
            prompt = (
                f"You are a supportive academic tutor. A student named {student_name} scored "
                f"{score_percentage:.1f}% (below 50%) on the topic '{topic_name}' in the course '{course_title}'.\n"
                f"{'Recommended course resource available: ' + material_title if material_title else ''}\n"
                f"Write a concise, actionable 2-3 sentence personalized study recommendation explaining what to focus on next."
            )
            response = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(temperature=0.5),
            )
            text = (response.text or "").strip()
            if text:
                return {"recommendation_text": text, "generated_by_ai": True}
        except Exception as exc:
            logger.warning("Gemini recommendation fallback: %s", exc)

    return {
        "recommendation_text": (
            f"Your score in {topic_name} ({score_percentage:.1f}%) is below the 50% mastery threshold. "
            f"Focus on core definitions, worked examples, and practice problems in {topic_name}.{material_hint}"
        ),
        "generated_by_ai": False,
    }
