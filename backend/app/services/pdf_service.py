"""PDF text extraction service using PyMuPDF."""

import fitz  # PyMuPDF
import re

def extract_text_from_pdf(file_bytes: bytes) -> tuple[str, int]:
    """
    Extract clean text from PDF bytes.

    Returns:
        tuple of (full_text, page_count)
    """
    # Open the document from memory
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    
    # CRITICAL: Capture the page count while the document is still open
    page_count = len(doc)
    pages_text: list[str] = []

    try:
        for page_num in range(page_count):
            page = doc[page_num]
            text = page.get_text("text")

            # Clean up common PDF artifacts
            text = _clean_page_text(text, page_num + 1)

            if text.strip():
                pages_text.append(text.strip())
    finally:
        # Ensure the document is closed even if an error occurs during extraction
        doc.close()

    full_text = "\n\n".join(pages_text)
    
    # Return the pre-captured page_count variable
    return full_text, page_count


def _clean_page_text(text: str, page_number: int) -> str:
    """Remove common PDF noise — headers, footers, page numbers, excess whitespace."""

    # Remove standalone page numbers (e.g., "  12  " or "Page 12")
    text = re.sub(r"(?i)^\s*page\s+\d+\s*$", "", text, flags=re.MULTILINE)
    text = re.sub(r"^\s*\d{1,4}\s*$", "", text, flags=re.MULTILINE)

    # Collapse multiple blank lines into one
    text = re.sub(r"\n{3,}", "\n\n", text)

    # Normalize whitespace within lines (but preserve paragraph breaks)
    lines = text.split("\n")
    cleaned = []
    for line in lines:
        line = re.sub(r"[ \t]+", " ", line).strip()
        cleaned.append(line)

    return "\n".join(cleaned)