"""Pydantic schemas for request/response validation."""

from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


# ── Source ──────────────────────────────────────────────────────────────────

class SourceCreate(BaseModel):
    subject: str = Field(..., example="English")
    grade_level: str = Field(..., example="4")
    topic: str = Field(..., example="Grammar")


class ChunkOut(BaseModel):
    id: int
    chunk_index: int
    text_content: str
    token_count: int

    class Config:
        from_attributes = True


class SourceOut(BaseModel):
    id: int
    filename: str
    subject: str
    grade_level: str
    topic: str
    total_pages: int
    upload_time: datetime
    chunk_count: int = 0

    class Config:
        from_attributes = True


# ── Question ────────────────────────────────────────────────────────────────

class QuestionOut(BaseModel):
    id: int
    chunk_id: int
    question: str
    type: str
    options: Optional[list[str]] = None
    answer: str
    difficulty: str
    explanation: Optional[str] = None
    hint: Optional[str] = None

    class Config:
        from_attributes = True


class QuizQuestionOut(BaseModel):
    """Question as served in a quiz — answer hidden, hint available."""
    id: int
    question: str
    type: str
    options: Optional[list[str]] = None
    difficulty: str
    hint: Optional[str] = None

    class Config:
        from_attributes = True


# ── Student ─────────────────────────────────────────────────────────────────

class StudentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)


class MasteryOut(BaseModel):
    topic: str
    subject: str
    current_level: str
    correct_streak: int
    incorrect_streak: int
    total_correct: int
    total_attempted: int
    hints_used: int

    class Config:
        from_attributes = True


class StudentOut(BaseModel):
    id: int
    name: str
    created_at: datetime
    mastery_levels: list[MasteryOut] = []

    class Config:
        from_attributes = True


# ── Answer / Quiz ───────────────────────────────────────────────────────────

class AnswerSubmit(BaseModel):
    student_id: int
    question_id: int
    selected_answer: str
    hint_used: bool = False


class AnswerResult(BaseModel):
    is_correct: bool
    correct_answer: str
    explanation: Optional[str] = None
    new_mastery_level: str
    streak_info: str
<<<<<<< HEAD
    # Surfaces the adaptive engine's decision explicitly so the UI can
    # call it out (e.g. a "Level Up!" banner) instead of burying it in text.
    previous_mastery_level: str
    level_direction: Optional[str] = None  # "up" | "down" | None
=======
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093


class QuizResponse(BaseModel):
    student_id: int
    topic: str
    subject: str
    current_level: str
    questions: list[QuizQuestionOut]
    pool_exhausted: bool = False


# ── Analytics ───────────────────────────────────────────────────────────────

class DifficultyBreakdown(BaseModel):
    difficulty: str
    total: int
    correct: int
    accuracy_pct: float


class RecentAnswer(BaseModel):
    question_text: str
    question_type: str
    difficulty: str
    selected_answer: str
    correct_answer: str
    is_correct: bool
    hint_used: bool
    answered_at: datetime


class AnalyticsOut(BaseModel):
    student_id: int
    student_name: str
    topic: str
    subject: str
    mastery_level: str
    total_questions: int
    total_correct: int
    accuracy_pct: float
    hints_used: int
    per_difficulty: list[DifficultyBreakdown]
    recent_answers: list[RecentAnswer]


<<<<<<< HEAD
# ── Quick Start (topic-only generation, no PDF required) ──────────────────────

class QuickGenerateRequest(BaseModel):
    """Kick off a quiz directly from a typed topic — no PDF upload needed.
    This is the primary/hero entry point; PDF upload remains available as
    an optional way to ground questions in specific material."""
    subject: str = Field(..., min_length=1, max_length=100, example="Biology")
    grade_level: str = Field(..., min_length=1, max_length=20, example="9")
    topic: str = Field(..., min_length=1, max_length=200, example="Photosynthesis")


# ── AI Tutor (live, spoken explanations) ───────────────────────────────────────

class TutorExplainRequest(BaseModel):
    question_id: int
    selected_answer: str


class TutorExplainResponse(BaseModel):
    explanation: str


=======
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
# ── Dashboard ───────────────────────────────────────────────────────────────

class TopicMasteryOut(BaseModel):
    topic: str
    subject: str
    level: str

class StudentDashboardOut(BaseModel):
    student_id: int
    student_name: str
    total_questions_attempted: int
    accuracy_pct: float
    masteries: list[TopicMasteryOut]


# ── LLM internal schema (for parsing LLM output) ───────────────────────────

class LLMGeneratedQuestion(BaseModel):
    question: str
    type: str
    options: Optional[list[str]] = None
    answer: str
    difficulty: str
    source_chunk_id: str
    explanation: str
    hint: Optional[str] = None
