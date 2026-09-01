"""Tubelight — FastAPI application entry point."""

import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base
from app.routers import ingest, generate, quiz, students, analytics

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(name)-25s | %(levelname)-7s | %(message)s",
)

# Create all tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Tubelight — Adaptive Quiz Engine",
    description=(
        "Backend prototype for adaptive educational assessments. "
        "Ingest PDFs, generate questions via LLM, and serve adaptive quizzes "
        "with hint scaffolding."
    ),
    version="1.0.0",
)

# CORS — allow the frontend to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(ingest.router, prefix="/api")
app.include_router(generate.router, prefix="/api")
app.include_router(quiz.router, prefix="/api")
app.include_router(students.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")


@app.get("/", tags=["Health"])
def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "Tubelight — Adaptive Quiz Engine",
        "version": "1.0.0",
    }
