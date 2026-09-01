"""Analytics router — student performance data for the dashboard."""

import logging
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models import Student, Answer, Question, Chunk, Source, StudentTopicMastery
from app.schemas import AnalyticsOut, DifficultyBreakdown, RecentAnswer, StudentDashboardOut

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Analytics"])


@router.get("/analytics", response_model=AnalyticsOut)
def get_analytics(
    student_id: int = Query(...),
    topic: str = Query(...),
    subject: str = Query(...),
    db: Session = Depends(get_db),
):
    """
    Get performance analytics for a student on a specific topic.

    Returns overall stats, per-difficulty breakdown, and recent answer history.
    """
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    # Get mastery level
    mastery = db.query(StudentTopicMastery).filter(
        StudentTopicMastery.student_id == student_id,
        StudentTopicMastery.topic == topic,
        StudentTopicMastery.subject == subject,
    ).first()

    mastery_level = mastery.current_level if mastery else "medium"

    # Get all answers for this student + topic
    answers = (
        db.query(Answer, Question)
        .join(Question, Answer.question_id == Question.id)
        .join(Chunk, Question.chunk_id == Chunk.id)
        .join(Source, Chunk.source_id == Source.id)
        .filter(
            Answer.student_id == student_id,
            Source.topic == topic,
            Source.subject == subject,
        )
        .order_by(Answer.answered_at.desc())
        .all()
    )

    total_questions = len(answers)
    total_correct = sum(1 for a, _ in answers if a.is_correct)
    hints_used = sum(1 for a, _ in answers if a.hint_used)
    accuracy_pct = round((total_correct / total_questions * 100), 1) if total_questions > 0 else 0.0

    # Per-difficulty breakdown
    diff_stats: dict[str, dict] = {}
    for answer, question in answers:
        d = question.difficulty
        if d not in diff_stats:
            diff_stats[d] = {"total": 0, "correct": 0}
        diff_stats[d]["total"] += 1
        if answer.is_correct:
            diff_stats[d]["correct"] += 1

    per_difficulty = [
        DifficultyBreakdown(
            difficulty=d,
            total=stats["total"],
            correct=stats["correct"],
            accuracy_pct=round((stats["correct"] / stats["total"] * 100), 1) if stats["total"] > 0 else 0.0,
        )
        for d, stats in sorted(diff_stats.items(), key=lambda x: ["easy", "medium", "hard"].index(x[0]) if x[0] in ["easy", "medium", "hard"] else 99)
    ]

    # Recent answers (last 20)
    recent_answers = [
        RecentAnswer(
            question_text=question.question,
            question_type=question.type,
            difficulty=question.difficulty,
            selected_answer=answer.selected_answer,
            correct_answer=question.answer,
            is_correct=answer.is_correct,
            hint_used=answer.hint_used,
            answered_at=answer.answered_at,
        )
        for answer, question in answers[:20]
    ]

    return AnalyticsOut(
        student_id=student_id,
        student_name=student.name,
        topic=topic,
        subject=subject,
        mastery_level=mastery_level,
        total_questions=total_questions,
        total_correct=total_correct,
        accuracy_pct=accuracy_pct,
        hints_used=hints_used,
        per_difficulty=per_difficulty,
        recent_answers=recent_answers,
    )


@router.get("/students/{student_id}/dashboard", response_model=StudentDashboardOut)
def get_student_dashboard(student_id: int, db: Session = Depends(get_db)):
    """
    Get high-level dashboard metrics for a returning student.
    
    Includes overall accuracy %, total questions attempted, and topic masteries.
    """
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    # Get all answers to calculate overall accuracy
    answers = db.query(Answer).filter(Answer.student_id == student_id).all()
    total_attempted = len(answers)
    total_correct = sum(1 for a in answers if a.is_correct)
    
    accuracy_pct = round((total_correct / total_attempted * 100), 1) if total_attempted > 0 else 0.0

    # Get mastery records
    mastery_records = db.query(StudentTopicMastery).filter(
        StudentTopicMastery.student_id == student_id
    ).all()

    from app.schemas import TopicMasteryOut
    masteries = [
        TopicMasteryOut(
            topic=m.topic,
            subject=m.subject,
            level=m.current_level
        )
        for m in mastery_records
    ]

    return StudentDashboardOut(
        student_id=student.id,
        student_name=student.name,
        total_questions_attempted=total_attempted,
        accuracy_pct=accuracy_pct,
        masteries=masteries
    )
