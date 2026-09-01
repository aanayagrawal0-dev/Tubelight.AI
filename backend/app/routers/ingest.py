"""PDF ingestion router — upload, extract, chunk, and persist."""

import logging
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Source, Chunk
from app.schemas import SourceOut, ChunkOut
from app.services.pdf_service import extract_text_from_pdf
from app.services.chunker import clean_text, chunk_text
from app.config import get_settings

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Ingestion"])
settings = get_settings()


@router.post("/upload-pdf", response_model=SourceOut, status_code=201)
async def upload_pdf(
    file: UploadFile = File(...),
    subject: str = Form(...),
    grade_level: str = Form(...),
    topic: str = Form(...),
    db: Session = Depends(get_db),
):
    """
    Upload a PDF, extract text, clean it, chunk it, and store everything.

    Returns the created source with chunk count.
    """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    # Read file bytes
    file_bytes = await file.read()
    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    # Extract text
    try:
        raw_text, page_count = extract_text_from_pdf(file_bytes)
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        raise HTTPException(status_code=422, detail=f"Could not extract text from PDF: {str(e)}")

    if not raw_text.strip():
        raise HTTPException(status_code=422, detail="No text could be extracted from this PDF.")

    # Clean and chunk
    cleaned = clean_text(raw_text)
    chunks_data = chunk_text(
        cleaned,
        max_tokens=settings.chunk_max_tokens,
        overlap_tokens=settings.chunk_overlap_tokens,
    )

    if not chunks_data:
        raise HTTPException(status_code=422, detail="Text was extracted but could not be chunked.")

    # Persist source
    source = Source(
        filename=file.filename,
        subject=subject,
        grade_level=grade_level,
        topic=topic,
        total_pages=page_count,
    )
    db.add(source)
    db.flush()

    # Persist chunks
    for cd in chunks_data:
        chunk = Chunk(
            source_id=source.id,
            chunk_index=cd["chunk_index"],
            text_content=cd["text_content"],
            token_count=cd["token_count"],
        )
        db.add(chunk)

    db.commit()
    db.refresh(source)

    logger.info(f"Ingested '{file.filename}': {len(chunks_data)} chunks from {page_count} pages")

    return SourceOut(
        id=source.id,
        filename=source.filename,
        subject=source.subject,
        grade_level=source.grade_level,
        topic=source.topic,
        total_pages=source.total_pages,
        upload_time=source.upload_time,
        chunk_count=len(chunks_data),
    )


@router.get("/sources", response_model=list[SourceOut])
def list_sources(db: Session = Depends(get_db)):
    """List all uploaded sources."""
    sources = db.query(Source).order_by(Source.upload_time.desc()).all()
    return [
        SourceOut(
            id=s.id,
            filename=s.filename,
            subject=s.subject,
            grade_level=s.grade_level,
            topic=s.topic,
            total_pages=s.total_pages,
            upload_time=s.upload_time,
            chunk_count=len(s.chunks),
        )
        for s in sources
    ]


@router.get("/sources/{source_id}/chunks", response_model=list[ChunkOut])
def get_chunks(source_id: int, db: Session = Depends(get_db)):
    """View all chunks for a source."""
    source = db.query(Source).filter(Source.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Source not found.")
    return source.chunks
