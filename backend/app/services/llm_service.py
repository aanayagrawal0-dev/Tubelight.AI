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
You are an expert Educational Content Designer for Peblo AI. Your task is to transform raw educational text into high-quality, structured assessment questions.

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
            max_tokens=8000,
        )

        raw_output = response.choices[0].message.content.strip()
        return _parse_llm_response(raw_output, chunk_id)

    except Exception as e:
        logger.error(f"LLM call failed for chunk {chunk_id}: {e}")
        raise RuntimeError(f"LLM generation failed: {str(e)}")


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
