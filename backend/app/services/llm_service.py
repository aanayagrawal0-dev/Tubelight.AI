"""LLM integration service — builds the prompt, calls Groq, parses JSON output.

Temperature is set to 0.2 for consistent, factual quiz generation.
"""

import json
import re
import logging
from groq import Groq
from app.config import get_settings
from app.schemas import LLMGeneratedQuestion

logger = logging.getLogger(__name__)
settings = get_settings()


def get_client() -> Groq:
    """Create a Groq client."""
    return Groq(api_key=settings.groq_api_key)


def build_prompt(
    source_id: int,
    chunk_id: int,
    grade: str,
    subject: str,
    topic: str,
    text_content: str,
) -> str:
    """Build the question-generation prompt with adaptive hint instruction."""
    return f"""### ROLE
<<<<<<< HEAD
You are an expert Educational Content Designer for Tubelight. Your task is to transform raw educational text into high-quality, structured assessment questions.
=======
You are an expert Educational Content Designer for Peblo AI. Your task is to transform raw educational text into high-quality, structured assessment questions.
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093

### INPUT DATA
- SOURCE_ID: {source_id}
- CHUNK_ID: {chunk_id}
- GRADE_LEVEL: {grade}
- SUBJECT: {subject}
- TOPIC: {topic}
- CONTENT: \"\"\"{text_content}\"\"\"

### INSTRUCTIONS
1. Analyze the CONTENT provided above.
2. Generate exactly 10 questions based ONLY on this content.
3. Include a mix of types: 4 Multiple Choice (MCQ), 2 True/False, 2 Fill-in-the-blank, and 2 of any type.
4. Ensure the vocabulary and complexity are appropriate for GRADE_LEVEL {grade}.
5. Assign a difficulty level ("easy", "medium", "hard") based on the cognitive depth required.
6. For each question, also generate a short, helpful "hint" that nudges the student toward the answer WITHOUT giving it away directly. The hint should scaffold their thinking.

### OUTPUT FORMAT
Return ONLY a valid JSON array of objects. Do not include any conversational filler. Each object must follow this schema:
{{
  "question": "The question text",
  "type": "MCQ | True/False | Fill-in-the-blank",
  "options": ["option1", "option2", "option3", "option4"],
  "answer": "The correct answer string",
  "difficulty": "easy | medium | hard",
  "source_chunk_id": "{chunk_id}",
  "explanation": "Briefly explain why this is the correct answer based on the text.",
  "hint": "A short, helpful clue that guides the student without revealing the answer."
}}

### CONSTRAINTS
- For Fill-in-the-blank, use an underscore (_) for the missing word in the question.
- For True/False, set options to ["True", "False"].
- Ensure the 'answer' matches one of the 'options' exactly for MCQs and True/False.
- All data must be traceable to the provided CONTENT.
- Return ONLY the JSON array, no markdown formatting, no code blocks."""


async def generate_questions_for_chunk(
    source_id: int,
    chunk_id: int,
    grade: str,
    subject: str,
    topic: str,
    text_content: str,
) -> list[LLMGeneratedQuestion]:
    """
    Call the LLM to generate questions for a single chunk.

    Uses temperature=0.2 for consistent, factual output.
    Validates and parses the JSON response with Pydantic.
    """
    prompt = build_prompt(source_id, chunk_id, grade, subject, topic, text_content)
    client = get_client()

    try:
        response = client.chat.completions.create(
            model=settings.llm_model,
            messages=[
                {
                    "role": "system",
                    "content": "You are a precise educational content generator. Always respond with valid JSON only.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=settings.llm_temperature,  # 0.2 — factual, not creative
<<<<<<< HEAD
            max_tokens=3000,
=======
            max_tokens=8000,
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        )

        raw_output = response.choices[0].message.content.strip()
        return _parse_llm_response(raw_output, chunk_id)

    except Exception as e:
        logger.error(f"LLM call failed for chunk {chunk_id}: {e}")
        raise RuntimeError(f"LLM generation failed: {str(e)}")


<<<<<<< HEAD
def build_quick_prompt(grade: str, subject: str, topic: str) -> str:
    """Build a question-generation prompt for the topic-only ("Quick Start")
    path — no source PDF/chunk exists, so the LLM draws on its own general
    knowledge of the subject instead of a provided CONTENT block."""
    return f"""### ROLE
You are an expert Educational Content Designer for Tubelight. A student
wants to practice a topic right now, with no uploaded material — generate
questions from your own general knowledge of the subject.

### INPUT DATA
- GRADE_LEVEL: {grade}
- SUBJECT: {subject}
- TOPIC: {topic}

### INSTRUCTIONS
1. Generate exactly 10 questions covering the core concepts of TOPIC within SUBJECT.
2. Include a mix of types: 4 Multiple Choice (MCQ), 2 True/False, 2 Fill-in-the-blank, and 2 of any type.
3. Ensure the vocabulary and complexity are appropriate for GRADE_LEVEL {grade}.
4. Assign a difficulty level ("easy", "medium", "hard") based on the cognitive depth required.
5. For each question, also generate a short, helpful "hint" that nudges the student toward the answer WITHOUT giving it away directly.
6. Keep every fact accurate and standard/textbook-level for this grade — do not invent obscure or disputed claims.

### OUTPUT FORMAT
Return ONLY a valid JSON array of objects. Do not include any conversational filler. Each object must follow this schema:
{{
  "question": "The question text",
  "type": "MCQ | True/False | Fill-in-the-blank",
  "options": ["option1", "option2", "option3", "option4"],
  "answer": "The correct answer string",
  "difficulty": "easy | medium | hard",
  "source_chunk_id": "0",
  "explanation": "Briefly explain why this is the correct answer.",
  "hint": "A short, helpful clue that guides the student without revealing the answer."
}}

### CONSTRAINTS
- For Fill-in-the-blank, use an underscore (_) for the missing word in the question.
- For True/False, set options to ["True", "False"].
- Ensure the 'answer' matches one of the 'options' exactly for MCQs and True/False.
- Return ONLY the JSON array, no markdown formatting, no code blocks."""


async def generate_questions_from_topic(
    grade: str,
    subject: str,
    topic: str,
) -> list[LLMGeneratedQuestion]:
    """Quick Start path: generate a question pool directly from a topic
    name, with no PDF/chunk required. Reuses the same parsing/validation
    as the PDF-grounded path."""
    prompt = build_quick_prompt(grade, subject, topic)
    client = get_client()

    try:
        response = client.chat.completions.create(
            model=settings.llm_model,
            messages=[
                {
                    "role": "system",
                    "content": "You are a precise educational content generator. Always respond with valid JSON only.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=settings.llm_temperature,
            max_tokens=3000,
        )
        raw_output = response.choices[0].message.content.strip()
        return _parse_llm_response(raw_output, chunk_id=0)
    except Exception as e:
        logger.error(f"LLM quick-generate call failed for topic '{topic}': {e}")
        raise RuntimeError(f"LLM generation failed: {str(e)}")


def build_tutor_prompt(
    question_text: str,
    options: list[str] | None,
    correct_answer: str,
    selected_answer: str,
    stored_explanation: str | None,
) -> str:
    """Build a prompt for a short, spoken-friendly, personalized tutor
    explanation reacting to the STUDENT'S OWN wrong answer — not just the
    generic stored explanation."""
    options_block = f"\nOptions were: {', '.join(options)}" if options else ""
    return f"""### ROLE
You are a warm, encouraging AI tutor speaking OUT LOUD to a student who just
answered a practice question incorrectly. This will be read aloud by
text-to-speech, so it must sound natural when spoken.

### CONTEXT
Question: "{question_text}"{options_block}
The student answered: "{selected_answer}"
The correct answer is: "{correct_answer}"
Reference explanation (for your own understanding, don't just repeat it verbatim): "{stored_explanation or ''}"

### INSTRUCTIONS
1. In 2-3 short sentences, gently explain WHY the correct answer is right, in simple, conversational language.
2. If it's instructive, briefly note what might have led to their specific wrong answer — but stay encouraging, never scolding.
3. End on an encouraging, forward-looking note (e.g. inviting them to try the next one).
4. Do NOT use markdown, bullet points, or any formatting — this is spoken text only.
5. Keep it under 60 words total so it stays quick to listen to.

Return ONLY the spoken explanation text, nothing else."""


async def generate_tutor_explanation(
    question_text: str,
    options: list[str] | None,
    correct_answer: str,
    selected_answer: str,
    stored_explanation: str | None,
) -> str:
    """Live AI Tutor Mode: generate a short, personalized, spoken-friendly
    explanation reacting to the student's specific wrong answer."""
    prompt = build_tutor_prompt(
        question_text, options, correct_answer, selected_answer, stored_explanation
    )
    client = get_client()

    try:
        response = client.chat.completions.create(
            model=settings.llm_model,
            messages=[
                {
                    "role": "system",
                    "content": "You are a warm, concise spoken-language AI tutor. Never use markdown.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.5,
            max_tokens=200,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"Tutor explanation call failed: {e}")
        # Graceful fallback so the UI always has something to say/speak
        return stored_explanation or "That wasn't quite right, but you're learning — let's try the next one."


=======
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
def _parse_llm_response(raw: str, chunk_id: int) -> list[LLMGeneratedQuestion]:
    """
    Parse and validate the LLM's JSON response.

    Handles common LLM quirks:
    - Markdown code block wrappers
    - Trailing commas
    - Extra text before/after the JSON
    """
    # Strip markdown code blocks if present
    cleaned = re.sub(r"^```(?:json)?\s*", "", raw, flags=re.MULTILINE)
    cleaned = re.sub(r"\s*```$", "", cleaned, flags=re.MULTILINE)
    cleaned = cleaned.strip()

    # Try to extract JSON array from the text
    match = re.search(r"\[.*\]", cleaned, re.DOTALL)
    if match:
        cleaned = match.group(0)

    # Remove trailing commas before ] or }
    cleaned = re.sub(r",\s*([}\]])", r"\1", cleaned)

    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse LLM JSON: {e}\nRaw output:\n{raw}")
        raise ValueError(f"LLM returned invalid JSON: {str(e)}")

    if not isinstance(data, list):
        data = [data]

    questions = []
    for item in data:
        # Ensure source_chunk_id matches
        item["source_chunk_id"] = str(chunk_id)

        # Default hint if LLM didn't generate one
        if not item.get("hint"):
            item["hint"] = "Think carefully about what the text says on this topic."

        try:
            q = LLMGeneratedQuestion(**item)
            questions.append(q)
        except Exception as e:
            logger.warning(f"Skipping malformed question: {e} — data: {item}")
            continue

    return questions
