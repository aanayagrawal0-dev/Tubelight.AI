"""Question generation router — triggers LLM to create questions from chunks."""

import logging
import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Source, Chunk, Question
<<<<<<< HEAD
from app.schemas import QuestionOut, SourceOut, QuickGenerateRequest
from app.services.llm_service import generate_questions_for_chunk, generate_questions_from_topic
=======
from app.schemas import QuestionOut
from app.services.llm_service import generate_questions_for_chunk
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Generation"])

def _get_question_hash(question_text: str, options: list[str] | None) -> str:
    """Create a fuzzy hash for a question and its options to detect duplicates."""
    # Remove all whitespace and non-alphanumeric characters, then lowercase
    clean_text = re.sub(r'[\W_]+', '', question_text).lower()
    
    if not options:
        return clean_text
        
    # Sort options to ignore order, clean them, and append to the hash
    clean_opts = [re.sub(r'[\W_]+', '', opt).lower() for opt in options]
    clean_opts.sort()
    return clean_text + "".join(clean_opts)

@router.post("/generate-questions/{source_id}", response_model=list[QuestionOut], status_code=201)
async def generate_questions(source_id: int, db: Session = Depends(get_db)):
    """
    Generate questions for all chunks of a source using the LLM.

    Skips chunks that already have questions to avoid duplicates.
    """
    source = db.query(Source).filter(Source.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Source not found.")

    chunks = db.query(Chunk).filter(Chunk.source_id == source_id).order_by(Chunk.chunk_index).all()
    if not chunks:
        raise HTTPException(status_code=404, detail="No chunks found for this source. Upload the PDF first.")

    # Get all existing questions for this source to build our deduplication set
    existing_qs = (
        db.query(Question)
        .join(Chunk)
        .filter(Chunk.source_id == source_id)
        .all()
    )
    existing_hashes = {
        _get_question_hash(q.question, q.options) for q in existing_qs
    }

    all_questions: list[Question] = []
    errors: list[str] = []

    for chunk in chunks:
        # Skip if chunk already has *any* questions (existing logic)
        existing_for_chunk = db.query(Question).filter(Question.chunk_id == chunk.id).first()
        if existing_for_chunk:
            logger.info(f"Chunk {chunk.id} already has questions, skipping chunk generation.")
            continue

        try:
            generated = await generate_questions_for_chunk(
                source_id=source.id,
                chunk_id=chunk.id,
                grade=source.grade_level,
                subject=source.subject,
                topic=source.topic,
                text_content=chunk.text_content,
            )

            for q_data in generated:
                q_hash = _get_question_hash(q_data.question, q_data.options)
                if q_hash in existing_hashes:
                    logger.info(f"Skipping duplicate question: {q_data.question[:50]}...")
                    continue

                question = Question(
                    chunk_id=chunk.id,
                    question=q_data.question,
                    type=q_data.type,
                    options=q_data.options,
                    answer=q_data.answer,
                    difficulty=q_data.difficulty,
                    explanation=q_data.explanation,
                    hint=q_data.hint,
                )
                db.add(question)
                all_questions.append(question)
                existing_hashes.add(q_hash)

        except Exception as e:
            error_msg = f"Chunk {chunk.id} (index {chunk.chunk_index}): {str(e)}"
            logger.error(error_msg)
            errors.append(error_msg)
            continue

    db.commit()

    # Refresh to get IDs
    for q in all_questions:
        db.refresh(q)

    logger.info(f"Generated {len(all_questions)} questions for source {source_id}. Errors: {len(errors)}")

    if not all_questions and errors:
        raise HTTPException(
            status_code=502,
            detail=f"LLM failed to generate questions. Errors: {'; '.join(errors)}",
        )

    return all_questions


<<<<<<< HEAD
@router.post("/quick-generate", response_model=SourceOut, status_code=201)
async def quick_generate(data: QuickGenerateRequest, db: Session = Depends(get_db)):
    """
    Quick Start: generate a quiz-ready question pool directly from a typed
    topic — no PDF upload required. This is the primary/hero entry point;
    uploading material in Study Center remains available as an optional
    way to ground questions in specific content.
    """
    source = Source(
        filename=f"Quick Topic: {data.topic}",
        subject=data.subject,
        grade_level=data.grade_level,
        topic=data.topic,
        total_pages=0,
    )
    db.add(source)
    db.flush()

    chunk = Chunk(
        source_id=source.id,
        chunk_index=0,
        text_content=f"[Quick Start — generated from AI general knowledge, topic: {data.topic}]",
        token_count=0,
    )
    db.add(chunk)
    db.flush()

    try:
        generated = await generate_questions_from_topic(
            grade=data.grade_level, subject=data.subject, topic=data.topic,
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=502, detail=f"LLM failed to generate questions: {str(e)}")

    if not generated:
        db.rollback()
        raise HTTPException(status_code=502, detail="LLM returned no questions for this topic. Try rephrasing it.")

    seen_hashes = set()
    count = 0
    for q_data in generated:
        q_hash = _get_question_hash(q_data.question, q_data.options)
        if q_hash in seen_hashes:
            continue
        seen_hashes.add(q_hash)
        question = Question(
            chunk_id=chunk.id,
            question=q_data.question,
            type=q_data.type,
            options=q_data.options,
            answer=q_data.answer,
            difficulty=q_data.difficulty,
            explanation=q_data.explanation,
            hint=q_data.hint,
        )
        db.add(question)
        count += 1

    db.commit()
    db.refresh(source)

    logger.info(f"Quick-generated {count} questions for topic '{data.topic}' ({data.subject})")

    return SourceOut(
        id=source.id,
        filename=source.filename,
        subject=source.subject,
        grade_level=source.grade_level,
        topic=source.topic,
        total_pages=source.total_pages,
        upload_time=source.upload_time,
        chunk_count=1,
    )


=======
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
@router.get("/questions", response_model=list[QuestionOut])
def list_all_questions(
    source_id: int | None = None,
    difficulty: str | None = None,
    db: Session = Depends(get_db),
):
    """List all generated questions with optional filters."""
    query = db.query(Question)

    if source_id is not None:
        query = query.join(Chunk).filter(Chunk.source_id == source_id)

    if difficulty:
        query = query.filter(Question.difficulty == difficulty)

    return query.all()


@router.post("/regenerate-questions/{source_id}", response_model=list[QuestionOut], status_code=201)
async def regenerate_questions(source_id: int, db: Session = Depends(get_db)):
    """
    Generate MORE questions for a source's chunks.

    Unlike generate-questions, this always generates new questions
    even if chunks already have some — but skips duplicates by text.
    """
    source = db.query(Source).filter(Source.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Source not found.")

    chunks = db.query(Chunk).filter(Chunk.source_id == source_id).order_by(Chunk.chunk_index).all()
    if not chunks:
        raise HTTPException(status_code=404, detail="No chunks found for this source.")

    # Get all existing questions for deduplication
    existing_qs = (
        db.query(Question)
        .join(Chunk)
        .filter(Chunk.source_id == source_id)
        .all()
    )
    existing_hashes = {
        _get_question_hash(q.question, q.options) for q in existing_qs
    }

    all_questions: list[Question] = []
    errors: list[str] = []

    for chunk in chunks:
        try:
            generated = await generate_questions_for_chunk(
                source_id=source.id,
                chunk_id=chunk.id,
                grade=source.grade_level,
                subject=source.subject,
                topic=source.topic,
                text_content=chunk.text_content,
            )

            for q_data in generated:
                # Skip if duplicate question text + options
                q_hash = _get_question_hash(q_data.question, q_data.options)
                if q_hash in existing_hashes:
                    logger.info(f"Skipping duplicate question: {q_data.question[:50]}...")
                    continue

                question = Question(
                    chunk_id=chunk.id,
                    question=q_data.question,
                    type=q_data.type,
                    options=q_data.options,
                    answer=q_data.answer,
                    difficulty=q_data.difficulty,
                    explanation=q_data.explanation,
                    hint=q_data.hint,
                )
                db.add(question)
                all_questions.append(question)
                existing_hashes.add(q_hash)

        except Exception as e:
            error_msg = f"Chunk {chunk.id} (index {chunk.chunk_index}): {str(e)}"
            logger.error(error_msg)
            errors.append(error_msg)
            continue

    db.commit()

    for q in all_questions:
        db.refresh(q)

    logger.info(f"Regenerated {len(all_questions)} new questions for source {source_id}. Errors: {len(errors)}")

    if not all_questions and errors:
        raise HTTPException(
            status_code=502,
            detail=f"LLM failed to regenerate questions. Errors: {'; '.join(errors)}",
        )

    return all_questions
