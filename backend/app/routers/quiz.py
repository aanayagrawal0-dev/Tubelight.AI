"""Quiz and answer submission router — the adaptive quiz endpoint.

POST /submit-answer uses an ATOMIC TRANSACTION:
    Save Answer + Update Mastery happen in a single db.commit().
    If anything fails, the entire transaction rolls back.
"""

import logging
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Student, Question, Answer
from app.schemas import AnswerSubmit, AnswerResult, QuizResponse, QuizQuestionOut
from app.services.adaptive import select_questions_adaptive, update_mastery_after_answer

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Quiz"])


@router.get("/quiz", response_model=QuizResponse)
def get_quiz(
    student_id: int = Query(...),
    topic: str = Query(...),
    subject: str = Query(...),
    count: int = Query(default=5, ge=1, le=20),
    db: Session = Depends(get_db),
):
    """
    Get an adaptive quiz for a student.

    Returns questions at the student's current mastery level.
    Each question includes a 'hint' field — the frontend should hide it
    behind a "Need a hint?" button.
    """
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    questions, current_level, pool_exhausted = select_questions_adaptive(
        db, student_id, topic, subject, count
    )

    if not questions:
        raise HTTPException(
            status_code=404,
            detail=f"No questions available for topic='{topic}', subject='{subject}'. "
                   f"Upload a PDF and generate questions first.",
        )

    quiz_questions = [
        QuizQuestionOut(
            id=q.id,
            question=q.question,
            type=q.type,
            options=q.options,
            difficulty=q.difficulty,
            hint=q.hint,
        )
        for q in questions
    ]

    return QuizResponse(
        student_id=student_id,
        topic=topic,
        subject=subject,
        current_level=current_level,
        questions=quiz_questions,
        pool_exhausted=pool_exhausted,
    )


@router.post("/submit-answer", response_model=AnswerResult)
def submit_answer(data: AnswerSubmit, db: Session = Depends(get_db)):
    """
    Submit an answer and update mastery — ATOMIC TRANSACTION.

    Both the answer record and mastery update happen in a single
    db.commit(). If either operation fails, the entire transaction
    rolls back, preventing inconsistent state.
    """
    # Validate student exists
    student = db.query(Student).filter(Student.id == data.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    # Validate question exists
    question = db.query(Question).filter(Question.id == data.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found.")

    # Check if already answered
    existing = db.query(Answer).filter(
        Answer.student_id == data.student_id,
        Answer.question_id == data.question_id,
    ).first()
    if existing:
        # Allow re-answering recycled questions — update the existing record
        existing.selected_answer = data.selected_answer
        existing.is_correct = data.selected_answer.strip().lower() == question.answer.strip().lower()
        existing.hint_used = data.hint_used
        is_correct = existing.is_correct

        # Update mastery
        mastery = update_mastery_after_answer(
            db=db,
            student_id=data.student_id,
            question=question,
            is_correct=is_correct,
            hint_used=data.hint_used,
        )
        db.commit()

        if is_correct:
            if data.hint_used:
                streak_info = "Correct, but hint was used — streak not advanced."
            else:
                streak_info = f"Correct! Streak: {mastery.correct_streak}/{3} to level up."
        else:
            if data.hint_used:
                streak_info = "Incorrect with hint — difficulty adjusted down."
            else:
                streak_info = f"Incorrect. Streak: {mastery.incorrect_streak}/{2} before level down."

        return AnswerResult(
            is_correct=is_correct,
            correct_answer=question.answer,
            explanation=question.explanation,
            new_mastery_level=mastery.current_level,
            streak_info=streak_info,
        )

    # Determine correctness
    is_correct = data.selected_answer.strip().lower() == question.answer.strip().lower()

    # ── ATOMIC TRANSACTION START ────────────────────────────────────────
    # Both operations use the same session — single commit at the end.

    # 1. Save the answer record
    answer = Answer(
        student_id=data.student_id,
        question_id=data.question_id,
        selected_answer=data.selected_answer,
        is_correct=is_correct,
        hint_used=data.hint_used,
    )
    db.add(answer)

    # 2. Update mastery (same transaction)
    mastery = update_mastery_after_answer(
        db=db,
        student_id=data.student_id,
        question=question,
        is_correct=is_correct,
        hint_used=data.hint_used,
    )

    # 3. Single commit — both succeed or both fail
    db.commit()
    # ── ATOMIC TRANSACTION END ──────────────────────────────────────────

    # Build streak info message
    if is_correct:
        if data.hint_used:
            streak_info = "Correct, but hint was used — streak not advanced."
        else:
            streak_info = f"Correct! Streak: {mastery.correct_streak}/{3} to level up."
    else:
        if data.hint_used:
            streak_info = "Incorrect with hint — difficulty adjusted down."
        else:
            streak_info = f"Incorrect. Streak: {mastery.incorrect_streak}/{2} before level down."

    return AnswerResult(
        is_correct=is_correct,
        correct_answer=question.answer,
        explanation=question.explanation,
        new_mastery_level=mastery.current_level,
        streak_info=streak_info,
    )
