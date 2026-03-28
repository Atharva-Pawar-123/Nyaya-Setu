"""
Nyaya Setu - PDF Processing Service (pdfplumber version)
"""

import re
import pdfplumber


def extract_text_from_pdf(file_path: str) -> dict:
    try:
        full_text = ""
        pages_text = []

        with pdfplumber.open(file_path) as pdf:
            total_pages = len(pdf.pages)
            for i, page in enumerate(pdf.pages):
                text = page.extract_text() or ""
                pages_text.append({"page": i + 1, "text": text, "char_count": len(text)})
                full_text += f"\n--- Page {i + 1} ---\n{text}"

        cleaned_text = clean_legal_text(full_text)
        return {
            "success": True,
            "full_text": cleaned_text,
            "pages": pages_text,
            "total_pages": total_pages,
            "metadata": {},
            "word_count": len(cleaned_text.split()),
            "char_count": len(cleaned_text)
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "full_text": "",
            "pages": [],
            "total_pages": 0
        }


def clean_legal_text(text: str) -> str:
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r' {2,}', ' ', text)
    text = re.sub(r'--- Page \d+ ---', '', text)
    return text.strip()


def chunk_document(text: str, chunk_size: int = 1000, overlap: int = 200) -> list:
    words = text.split()
    chunks = []
    for i in range(0, len(words), chunk_size - overlap):
        chunk_words = words[i:i + chunk_size]
        chunk_text = ' '.join(chunk_words)
        if len(chunk_text.strip()) > 100:
            chunks.append({
                "text": chunk_text,
                "start_idx": i,
                "end_idx": i + len(chunk_words),
                "chunk_id": len(chunks)
            })
    return chunks


def get_document_stats(text: str) -> dict:
    words = text.split()
    sentences = re.split(r'[.!?]+', text)
    sections = []
    patterns = [
        r'[Ss]ection\s+\d+[A-Za-z]?\s+(?:of\s+the\s+)?(?:IPC|CrPC|CPC)',
        r'Article\s+\d+[A-Za-z]?(?:\(\d+\))?'
    ]
    for pattern in patterns:
        sections.extend(re.findall(pattern, text))
    return {
        "word_count": len(words),
        "sentence_count": len([s for s in sentences if len(s.strip()) > 10]),
        "char_count": len(text),
        "estimated_read_time_mins": max(1, len(words) // 200),
        "sections_cited": list(set(sections))[:20],
    }

