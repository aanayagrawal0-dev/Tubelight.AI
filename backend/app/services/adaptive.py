"""Adaptive difficulty engine — the backend secret sauce.

Handles:
- Selecting the right difficulty for a student based on mastery
- Updating mastery after each answer (with hint penalty)
- Atomic mastery transitions: easy ↔ medium ↔ hard
"""

from sqlalchemy.orm import Session
from app.models import Question, StudentTopicMastery, Answer
from app.config import get_settings

settings = get_settings()

DIFFICULTY_LADDER = ["easy", "medium", "hard"]


def get_or_create_mastery(
    db: Session,
    student_id: int,
    topic: str,
    subject: str,
) -> StudentTopicMastery:
    """Get existing mastery record or create a new one starting at 'medium'."""
    mastery = db.query(StudentTopicMastery).filter(
        StudentTopicMastery.student_id == student_id,
        StudentTopicMastery.topic == topic,
        StudentTopicMastery.subject == subject,
    ).first()

    if not mastery:
        mastery = StudentTopicMastery(
            student_id=student_id,
            topic=topic,
            subject=subject,
            current_level="medium",
            correct_streak=0,
            incorrect_streak=0,
            total_correct=0,
            total_attempted=0,
            hints_used=0,
        )
        db.add(mastery)
        db.flush()  # Get the ID without committing

    return mastery


def select_questions_adaptive(
    db: Session,
    student_id: int,
    topic: str,
    subject: str,
    count: int = 5,
) -> tuple[list[Question], str, bool]:
    """
    Select questions at the appropriate difficulty for this student.

    Strategy:
        1. Get student's current mastery level for topic+subject
        2. Query questions at that difficulty
        3. Exclude already-answered questions
        4. If not enough at target level, fall back to adjacent levels
        5. If STILL not enough (pool exhausted), recycle previously-answered
           questions — wrong answers first, then correct ones.

    Returns:
        tuple of (questions, current_difficulty_level, pool_exhausted)
    """
    import random
    mastery = get_or_create_mastery(db, student_id, topic, subject)
    target_level = mastery.current_level

    # Get IDs of questions the student already answered
    answered_ids = (
        db.query(Answer.question_id)
        .filter(Answer.student_id == student_id)
        .subquery()
    )

    # Build base query: questions matching topic through chunk → source
    from app.models import Chunk, Source
    base_query = (
        db.query(Question)
        .join(Chunk)
        .join(Source)
        .filter(
            Source.topic == topic,
            Source.subject == subject,
            Question.id.notin_(answered_ids),
        )
    )

    # Try target difficulty first
    questions = base_query.filter(Question.difficulty == target_level).limit(count).all()

    # Fall back to adjacent difficulties if not enough questions
    if len(questions) < count:
        idx = DIFFICULTY_LADDER.index(target_level) if target_level in DIFFICULTY_LADDER else 1
        fallback_order = []

        # Try one level down, then one level up
        if idx > 0:
            fallback_order.append(DIFFICULTY_LADDER[idx - 1])
        if idx < len(DIFFICULTY_LADDER) - 1:
            fallback_order.append(DIFFICULTY_LADDER[idx + 1])

        existing_ids = {q.id for q in questions}
        for fallback in fallback_order:
            if len(questions) >= count:
                break
            extra = (
                base_query
                .filter(
                    Question.difficulty == fallback,
                    Question.id.notin_(existing_ids),
                )
                .limit(count - len(questions))
                .all()
            )
            questions.extend(extra)
            existing_ids.update(q.id for q in extra)

    pool_exhausted = len(questions) < count

    # If pool is exhausted, recycle previously-answered questions
    if pool_exhausted:
        existing_ids = {q.id for q in questions}
        needed = count - len(questions)

        # Prioritize questions the student got WRONG (they need more practice)
        wrong_answers = (
            db.query(Question)
            .join(Chunk)
            .join(Source)
            .join(Answer, Answer.question_id == Question.id)
            .filter(
                Source.topic == topic,
                Source.subject == subject,
                Answer.student_id == student_id,
                Answer.is_correct == False,
                Question.id.notin_(existing_ids),
            )
            .limit(needed)
            .all()
        )
        questions.extend(wrong_answers)
        existing_ids.update(q.id for q in wrong_answers)
        needed = count - len(questions)

        # If still not enough, add correctly-answered questions too
        if needed > 0:
            correct_answers = (
                db.query(Question)
                .join(Chunk)
                .join(Source)
                .join(Answer, Answer.question_id == Question.id)
                .filter(
                    Source.topic == topic,
                    Source.subject == subject,
                    Answer.student_id == student_id,
                    Answer.is_correct == True,
                    Question.id.notin_(existing_ids),
                )
                .limit(needed)
                .all()
            )
            questions.extend(correct_answers)

    # Shuffle for variety
    random.shuffle(questions)

    return questions, target_level, pool_exhausted


def update_mastery_after_answer(
    db: Session,
    student_id: int,
    question: Question,
    is_correct: bool,
    hint_used: bool,
<<<<<<< HEAD
) -> tuple[StudentTopicMastery, str]:
=======
) -> StudentTopicMastery:
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    """
    Update a student's mastery level after answering a question.

    This is called within the SAME transaction as saving the answer
    to ensure atomic consistency.

    Hint penalty logic:
    - correct + no hint → full streak point
    - correct + hint used → half streak point (streak += 0, but still counts as correct)
    - incorrect + no hint → normal streak penalty
    - incorrect + hint used → double penalty (immediate downgrade attempt)
<<<<<<< HEAD

    Returns:
        tuple of (mastery, previous_level) — previous_level is the
        difficulty the student was AT before this answer was processed,
        so callers can tell whether the adaptive engine just changed it.
=======
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    """
    # Get topic/subject from the question's source
    from app.models import Chunk, Source
    chunk = db.query(Chunk).filter(Chunk.id == question.chunk_id).first()
    source = db.query(Source).filter(Source.id == chunk.source_id).first()

    mastery = get_or_create_mastery(db, student_id, source.topic, source.subject)
<<<<<<< HEAD
    previous_level = mastery.current_level
=======
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093

    # Update totals
    mastery.total_attempted += 1
    if hint_used:
        mastery.hints_used += 1

    if is_correct:
        mastery.total_correct += 1

        if hint_used:
            # Hint penalty: correct + hint = streak doesn't advance
            # But we reset the incorrect streak
            mastery.incorrect_streak = 0
            # Don't increment correct_streak — this is the "cost" of using a hint
        else:
            # Full credit
            mastery.incorrect_streak = 0
            mastery.correct_streak += 1

            # Check for upgrade
            if mastery.correct_streak >= settings.streak_to_upgrade:
                _upgrade_difficulty(mastery)
                mastery.correct_streak = 0
    else:
        # Incorrect answer
        mastery.correct_streak = 0

        if hint_used:
            # Double penalty: incorrect + hint = immediate downgrade attempt
            _downgrade_difficulty(mastery)
            mastery.incorrect_streak = 0  # Reset after forced downgrade
        else:
            mastery.incorrect_streak += 1

            # Check for downgrade
            if mastery.incorrect_streak >= settings.streak_to_downgrade:
                _downgrade_difficulty(mastery)
                mastery.incorrect_streak = 0

<<<<<<< HEAD
    return mastery, previous_level
=======
    return mastery
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093


def _upgrade_difficulty(mastery: StudentTopicMastery) -> None:
    """Move difficulty UP one level (if possible)."""
    idx = DIFFICULTY_LADDER.index(mastery.current_level) if mastery.current_level in DIFFICULTY_LADDER else 1
    if idx < len(DIFFICULTY_LADDER) - 1:
        mastery.current_level = DIFFICULTY_LADDER[idx + 1]


def _downgrade_difficulty(mastery: StudentTopicMastery) -> None:
    """Move difficulty DOWN one level (if possible)."""
    idx = DIFFICULTY_LADDER.index(mastery.current_level) if mastery.current_level in DIFFICULTY_LADDER else 1
    if idx > 0:
        mastery.current_level = DIFFICULTY_LADDER[idx - 1]
