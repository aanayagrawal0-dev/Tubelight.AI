"""Text cleaning and chunking service.

Splits extracted PDF text into manageable chunks for LLM processing.
Chunks are paragraph-aware to avoid breaking mid-sentence.
"""

import re


def clean_text(raw_text: str) -> str:
    """Deep-clean extracted text for LLM consumption."""

    # Fix hyphenated line breaks (e.g. "gram-\nmar" -> "grammar")
    text = re.sub(r"-\n(\w)", r"\1", raw_text)

    # Collapse multiple spaces/tabs
    text = re.sub(r"[ \t]+", " ", text)

    # Remove non-printable characters (but keep newlines)
    text = re.sub(r"[^\S\n]+", " ", text)

    # Normalize paragraph separators
    text = re.sub(r"\n{2,}", "\n\n", text)

    return text.strip()


def chunk_text(
    text: str,
    max_tokens: int = 700,
    overlap_tokens: int = 50,
) -> list[dict]:
    """
    Split text into overlapping chunks, respecting paragraph boundaries.

    Each chunk is a dict with:
        - chunk_index: int
        - text_content: str
        - token_count: int (approximate, using whitespace tokenization)

    Strategy:
        1. Split by paragraph (\n\n)
        2. Greedily merge paragraphs until hitting max_tokens
        3. Add overlap from previous chunk for context continuity
    """
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]

    if not paragraphs:
        return []

    chunks = []
    current_paragraphs: list[str] = []
    current_token_count = 0
    overlap_text: str = ""

    for para in paragraphs:
        para_tokens = _estimate_tokens(para)

        # If a single paragraph exceeds max_tokens, split it by sentences
        if para_tokens > max_tokens:
            # Flush current buffer first
            if current_paragraphs:
                chunk_text_content = overlap_text + "\n\n".join(current_paragraphs)  # pyre-ignore[58]
                chunks.append({
                    "chunk_index": len(chunks),
                    "text_content": chunk_text_content.strip(),
                    "token_count": _estimate_tokens(chunk_text_content),
                })
                overlap_text = _get_overlap(current_paragraphs, overlap_tokens)
                current_paragraphs = []
                current_token_count = 0

            # Split the large paragraph by sentences
            for sub_chunk in _split_long_paragraph(para, max_tokens, overlap_tokens):
                chunk_text_content = overlap_text + sub_chunk  # pyre-ignore[58]
                chunks.append({
                    "chunk_index": len(chunks),
                    "text_content": chunk_text_content.strip(),
                    "token_count": _estimate_tokens(chunk_text_content),
                })
                overlap_text = sub_chunk[-(overlap_tokens * 5):]  # rough char estimate
            continue

        # Would adding this paragraph exceed the limit?
        if current_token_count + para_tokens > max_tokens and current_paragraphs:  # pyre-ignore[58]
            chunk_text_content = overlap_text + "\n\n".join(current_paragraphs)  # pyre-ignore[58]
            chunks.append({
                "chunk_index": len(chunks),
                "text_content": chunk_text_content.strip(),
                "token_count": _estimate_tokens(chunk_text_content),
            })
            overlap_text = _get_overlap(current_paragraphs, overlap_tokens)
            current_paragraphs = []
            current_token_count = 0

        current_paragraphs.append(para)
        current_token_count += para_tokens

    # Flush remaining
    if current_paragraphs:
        chunk_text_content = overlap_text + "\n\n".join(current_paragraphs)  # pyre-ignore[58]
        chunks.append({
            "chunk_index": len(chunks),
            "text_content": chunk_text_content.strip(),
            "token_count": _estimate_tokens(chunk_text_content),
        })

    return chunks


def _estimate_tokens(text: str) -> int:
    """Rough token count using whitespace split (~1.3 tokens per word)."""
    return int(len(text.split()) * 1.3)


def _get_overlap(paragraphs: list[str], overlap_tokens: int) -> str:
    """Get the last N tokens worth of text for overlap."""
    full = " ".join(paragraphs)
    words = full.split()
    overlap_words = words[-overlap_tokens:] if len(words) > overlap_tokens else words
    return " ".join(overlap_words) + "\n\n"


def _split_long_paragraph(text: str, max_tokens: int, overlap_tokens: int) -> list[str]:
    """Split an oversized paragraph by sentences."""
    sentences = re.split(r"(?<=[.!?])\s+", text)
    sub_chunks = []
    current = []
    current_count = 0

    for sent in sentences:
        sent_tokens = _estimate_tokens(sent)
        if current_count + sent_tokens > max_tokens and current:
            sub_chunks.append(" ".join(current))
            current = []
            current_count = 0
        current.append(sent)
        current_count += sent_tokens

    if current:
        sub_chunks.append(" ".join(current))

    return sub_chunks
