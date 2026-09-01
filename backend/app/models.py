<<<<<<< HEAD
"""SQLAlchemy ORM models — the full data model for Tubelight."""
=======
"""SQLAlchemy ORM models — the full data model for Peblo AI."""
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093

from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Text, Float, Boolean,
    DateTime, ForeignKey, JSON, Enum as SAEnum,
)
from sqlalchemy.orm import relationship
from app.database import Base


class Source(Base):
    """An uploaded PDF document."""
    __tablename__ = "sources"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    subject = Column(String(100), nullable=False)
    grade_level = Column(String(20), nullable=False)
    topic = Column(String(200), nullable=False)
    total_pages = Column(Integer, default=0)
    upload_time = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    chunks = relationship("Chunk", back_populates="source", cascade="all, delete-orphan")


class Chunk(Base):
    """A text chunk extracted from a source PDF."""
    __tablename__ = "chunks"

    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("sources.id", ondelete="CASCADE"), nullable=False)
    chunk_index = Column(Integer, nullable=False)
    text_content = Column(Text, nullable=False)
    token_count = Column(Integer, default=0)

    source = relationship("Source", back_populates="chunks")
    questions = relationship("Question", back_populates="chunk", cascade="all, delete-orphan")


class Question(Base):
    """A generated assessment question linked to its source chunk."""
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    chunk_id = Column(Integer, ForeignKey("chunks.id", ondelete="CASCADE"), nullable=False)
    question = Column(Text, nullable=False)
    type = Column(String(30), nullable=False)  # MCQ, True/False, Fill-in-the-blank
    options = Column(JSON, nullable=True)  # JSON array for MCQ, null otherwise
    answer = Column(String(500), nullable=False)
    difficulty = Column(String(10), nullable=False)  # easy, medium, hard
    explanation = Column(Text, nullable=True)
    hint = Column(Text, nullable=True)  # LLM-generated adaptive hint

    chunk = relationship("Chunk", back_populates="questions")
    answers = relationship("Answer", back_populates="question", cascade="all, delete-orphan")


class Student(Base):
    """A student profile."""
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    mastery_levels = relationship("StudentTopicMastery", back_populates="student", cascade="all, delete-orphan")
    answers = relationship("Answer", back_populates="student", cascade="all, delete-orphan")


class StudentTopicMastery(Base):
    """Tracks a student's current skill level per topic+subject."""
    __tablename__ = "student_topic_mastery"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    topic = Column(String(200), nullable=False)
    subject = Column(String(100), nullable=False)
    current_level = Column(String(10), default="medium")  # easy, medium, hard
    correct_streak = Column(Integer, default=0)
    incorrect_streak = Column(Integer, default=0)
    total_correct = Column(Integer, default=0)
    total_attempted = Column(Integer, default=0)
    hints_used = Column(Integer, default=0)

    student = relationship("Student", back_populates="mastery_levels")


class Answer(Base):
    """A student's answer to a question — immutable audit trail."""
    __tablename__ = "answers"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False)
    selected_answer = Column(String(500), nullable=False)
    is_correct = Column(Boolean, nullable=False)
    hint_used = Column(Boolean, default=False)
    answered_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    student = relationship("Student", back_populates="answers")
    question = relationship("Question", back_populates="answers")
