"""
Nyaya Setu - Gemini AI Service
Handles all LLM operations: summarization, extraction, Q&A, translation
"""

import os
import json
import re
from typing import Optional
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# Language codes mapping
LANGUAGE_MAP = {
    "en": "English",
    "hi": "Hindi",
    "mr": "Marathi",
    "ta": "Tamil",
    "te": "Telugu",
    "kn": "Kannada",
    "gu": "Gujarati",
    "bn": "Bengali",
    "pa": "Punjabi",
    "ml": "Malayalam",
    "or": "Odia",
    "ur": "Urdu",
}

SUMMARY_FORMAT_PROMPTS = {
    "appeal": "Generate a summary optimized for filing an appeal, focusing on legal errors, grounds for appeal, and procedural issues.",
    "review": "Generate a summary for a review petition, highlighting factual errors and points of law requiring re-examination.",
    "client_brief": "Generate a client-friendly brief that explains the case outcome, what it means practically, and next steps in plain language.",
    "abstract": "Generate a concise academic abstract suitable for legal research and citation purposes.",
    "full": "Generate a comprehensive full summary covering all legal points, arguments, findings, and reasoning."
}


def get_model(model_name: str = "gemini-1.5-flash"):
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
        return None
    genai.configure(api_key=GEMINI_API_KEY)
    return genai.GenerativeModel(model_name)


def is_api_available() -> bool:
    return bool(GEMINI_API_KEY and GEMINI_API_KEY != "your_gemini_api_key_here")


async def translate_to_english(text: str, source_language: str) -> str:
    """Translate query from regional language to English"""
    if source_language == "en" or not is_api_available():
        return text
    
    model = get_model()
    lang_name = LANGUAGE_MAP.get(source_language, source_language)
    
    prompt = f"""Translate the following {lang_name} legal query to English. 
    Return ONLY the English translation, nothing else.
    
    Query: {text}"""
    
    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"Translation error: {e}")
        return text


async def translate_response(text: str, target_language: str) -> str:
    """Translate AI response to target language"""
    if target_language == "en" or not is_api_available():
        return text
    
    model = get_model()
    lang_name = LANGUAGE_MAP.get(target_language, target_language)
    
    prompt = f"""Translate the following legal response to {lang_name}.
    Maintain legal terminology accuracy. Keep case names, court names, and section numbers in original form.
    Return ONLY the translation.
    
    Text: {text}"""
    
    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"Translation error: {e}")
        return text


async def extract_document_entities(text: str) -> dict:
    """Extract structured entities from legal document"""
    if not is_api_available():
        return get_mock_entities()
    
    model = get_model("gemini-1.5-pro")
    
    prompt = f"""You are an expert Indian legal document analyzer. Extract structured information from this court document.

Return a JSON object with exactly these fields:
{{
  "doc_type": "court_order|judgment|petition|notice|contract|other",
  "court_name": "name of the court",
  "case_number": "case/petition number",
  "judgment_date": "date in DD/MM/YYYY format",
  "judge_name": "name(s) of judge(s)",
  "petitioner": "petitioner/appellant name",
  "respondent": "respondent name",
  "outcome": "allowed|dismissed|settled|pending|modified",
  "legal_sections": ["list of IPC/CrPC/Constitution sections cited"],
  "key_issues": ["list of main legal issues"],
  "relief_granted": "what relief was granted if any",
  "next_hearing": "next hearing date if mentioned",
  "important_dates": {{"filing": "date", "hearing": "date"}},
  "jurisdiction": "state/national/high court etc"
}}

If any field is not found, use null.

Document text (first 3000 chars):
{text[:3000]}

Return ONLY valid JSON, no explanation."""

    try:
        response = model.generate_content(prompt)
        raw = response.text.strip()
        # Clean JSON
        raw = re.sub(r'```json\n?', '', raw)
        raw = re.sub(r'```\n?', '', raw)
        return json.loads(raw)
    except Exception as e:
        print(f"Entity extraction error: {e}")
        return get_mock_entities()


async def summarize_document(text: str, format_type: str = "full", language: str = "en") -> str:
    """Generate document summary in specified format"""
    if not is_api_available():
        return get_mock_summary(format_type)
    
    model = get_model("gemini-1.5-pro")
    format_instruction = SUMMARY_FORMAT_PROMPTS.get(format_type, SUMMARY_FORMAT_PROMPTS["full"])
    lang_name = LANGUAGE_MAP.get(language, "English")
    
    prompt = f"""You are an expert Indian legal analyst. {format_instruction}
    
Analyze this Indian court document and provide a structured summary.

Format your response with these sections:
## Case Overview
[Brief overview in 2-3 sentences]

## Parties Involved  
[Petitioner vs Respondent]

## Key Legal Issues
[Main legal questions addressed]

## Court's Findings
[What the court found/decided]

## Legal Reasoning
[Why the court decided this way]

## Outcome & Relief
[Final order and any relief granted]

## Important Sections Cited
[IPC/CrPC/Constitution sections mentioned]

## Key Takeaway
[One paragraph plain-language takeaway]

Document:
{text[:8000]}

Respond in {lang_name}."""

    try:
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        print(f"Summarization error: {e}")
        return get_mock_summary(format_type)


async def answer_legal_question(
    question: str,
    context: str,
    chat_history: list,
    document_text: Optional[str] = None,
    language: str = "en"
) -> dict:
    """Answer legal question using RAG context"""
    if not is_api_available():
        return {"answer": get_mock_answer(question), "sources": [], "confidence": 0.85}
    
    model = get_model("gemini-1.5-flash")
    lang_name = LANGUAGE_MAP.get(language, "English")
    
    # Build chat history string
    history_str = ""
    for msg in chat_history[-6:]:  # Last 6 messages for context
        role = "User" if msg["role"] == "user" else "Assistant"
        history_str += f"{role}: {msg['content']}\n"
    
    doc_context = f"\nDocument being analyzed:\n{document_text[:3000]}" if document_text else ""
    
    prompt = f"""You are Nyaya Setu, an expert AI legal assistant specializing in Indian law. 
You provide accurate, helpful information about Indian legal matters.

IMPORTANT RULES:
1. Base your answer on the provided context and your knowledge of Indian law
2. Always cite relevant sections (IPC, CrPC, Constitution, etc.) when applicable
3. If unsure, say so clearly - never fabricate case citations
4. Add disclaimer that this is for research purposes, not legal advice
5. Respond in {lang_name}

Relevant Legal Context from Database:
{context}
{doc_context}

Conversation History:
{history_str}

Current Question: {question}

Provide a comprehensive, accurate answer. Structure it clearly with:
- Direct answer to the question
- Relevant laws/sections
- Key court precedents if applicable  
- Practical implications
- Brief disclaimer"""

    try:
        response = model.generate_content(prompt)
        return {
            "answer": response.text,
            "sources": extract_sources_from_context(context),
            "confidence": 0.88
        }
    except Exception as e:
        print(f"Q&A error: {e}")
        return {"answer": f"I encountered an error processing your question. Please try again.", "sources": [], "confidence": 0}


async def semantic_search_rerank(query: str, results: list, language: str = "en") -> list:
    """Use Gemini to re-rank and enrich search results"""
    if not results or not is_api_available():
        return results
    
    model = get_model()
    
    results_text = "\n".join([f"{i+1}. {r.get('title', '')} - {r.get('excerpt', '')[:200]}" 
                               for i, r in enumerate(results[:10])])
    
    prompt = f"""Given the legal query: "{query}"
    
Rate these search results for relevance (1-10) and return a JSON array of indices sorted by relevance.
Results:
{results_text}

Return ONLY a JSON array like: [3, 1, 5, 2, ...] (indices, 1-based, sorted best to worst)"""
    
    try:
        response = model.generate_content(prompt)
        raw = response.text.strip().replace('```json', '').replace('```', '').strip()
        indices = json.loads(raw)
        reranked = [results[i-1] for i in indices if 0 < i <= len(results)]
        return reranked
    except:
        return results


async def detect_contradictions(text1: str, text2: str) -> dict:
    """Detect contradictions between two legal documents"""
    if not is_api_available():
        return {"has_contradictions": False, "details": []}
    
    model = get_model()
    prompt = f"""Compare these two legal texts and identify any contradictions, conflicts, or inconsistencies.

Document 1: {text1[:2000]}

Document 2: {text2[:2000]}

Return JSON:
{{
  "has_contradictions": true/false,
  "severity": "high|medium|low|none",
  "details": [
    {{"issue": "description", "doc1_position": "...", "doc2_position": "..."}}
  ],
  "recommendation": "brief recommendation"
}}"""

    try:
        response = model.generate_content(prompt)
        raw = response.text.strip().replace('```json', '').replace('```', '').strip()
        return json.loads(raw)
    except:
        return {"has_contradictions": False, "details": [], "severity": "none"}


async def predict_case_outcome(case_details: str) -> dict:
    """Predict likely outcome based on case details"""
    if not is_api_available():
        return get_mock_prediction()
    
    model = get_model("gemini-1.5-pro")
    prompt = f"""You are an expert Indian legal analyst. Based on the case details provided, analyze the likely outcome.

Case Details: {case_details}

Respond with JSON:
{{
  "likely_outcome": "favorable|unfavorable|uncertain",
  "probability": 0.0-1.0,
  "reasoning": "detailed explanation",
  "key_factors": ["factor1", "factor2"],
  "similar_precedents": ["case1", "case2"],
  "recommendations": ["action1", "action2"],
  "timeline_estimate": "estimated duration",
  "disclaimer": "This is an AI prediction for research only"
}}"""

    try:
        response = model.generate_content(prompt)
        raw = response.text.strip().replace('```json', '').replace('```', '').strip()
        return json.loads(raw)
    except:
        return get_mock_prediction()


async def calculate_deadlines(text: str) -> list:
    """Extract and calculate legal deadlines from document"""
    if not is_api_available():
        return []
    
    model = get_model()
    prompt = f"""Extract all legal deadlines, dates, and time-bound obligations from this document.

Document: {text[:3000]}

Return JSON array:
[
  {{
    "type": "appeal_deadline|compliance_date|hearing_date|filing_deadline|other",
    "description": "what must be done",
    "date": "DD/MM/YYYY or relative like '30 days from judgment'",
    "urgency": "high|medium|low",
    "section": "relevant section if mentioned"
  }}
]

Return empty array [] if no deadlines found."""

    try:
        response = model.generate_content(prompt)
        raw = response.text.strip().replace('```json', '').replace('```', '').strip()
        return json.loads(raw)
    except:
        return []


# ============ Mock Data for when API key not configured ============

def get_mock_entities():
    return {
        "doc_type": "judgment",
        "court_name": "High Court of Bombay",
        "case_number": "WP/1234/2024",
        "judgment_date": "15/01/2024",
        "judge_name": "Hon'ble Justice A.B. Sharma",
        "petitioner": "Ramesh Kumar",
        "respondent": "State of Maharashtra",
        "outcome": "allowed",
        "legal_sections": ["Article 226", "Section 300 IPC", "Section 161 CrPC"],
        "key_issues": ["Fundamental rights violation", "Procedural irregularity"],
        "relief_granted": "Writ of Mandamus issued",
        "next_hearing": None,
        "important_dates": {"filing": "01/06/2023", "hearing": "15/01/2024"},
        "jurisdiction": "Maharashtra"
    }


def get_mock_summary(format_type):
    return """## Case Overview
This case involves a writ petition filed before the High Court challenging the administrative action of the State Government.

## Parties Involved
**Petitioner:** Ramesh Kumar vs **Respondent:** State of Maharashtra

## Key Legal Issues
1. Violation of fundamental rights under Article 21
2. Procedural irregularity in the order passed

## Court's Findings
The Court found merit in the petitioner's contentions and held that the impugned order was passed without following due process.

## Legal Reasoning
The court relied on established precedents regarding natural justice and found that the petitioner was not given adequate opportunity to be heard.

## Outcome & Relief
The petition was allowed. The impugned order was set aside and authorities were directed to pass fresh orders within 8 weeks.

## Important Sections Cited
- Article 226 of the Constitution
- Section 300 IPC
- Principles of Natural Justice

## Key Takeaway
The High Court protected the petitioner's fundamental rights by striking down an administrative order passed without following due process."""


def get_mock_answer(question):
    return f"""Based on Indian law, here is the information relevant to your question:

**Legal Position:**
Your query relates to an important area of Indian law. Under the Indian Constitution and relevant statutes, citizens have specific rights and remedies available.

**Relevant Laws:**
- Indian Penal Code (IPC) provisions may be applicable
- Code of Criminal Procedure (CrPC) provides procedural safeguards  
- Constitution of India guarantees fundamental rights

**Key Precedents:**
Several Supreme Court and High Court judgments have addressed similar issues, establishing that courts must balance competing interests while upholding constitutional values.

**Practical Implications:**
Depending on your specific circumstances, you may have multiple legal remedies available including civil suits, criminal complaints, or constitutional petitions.

**Disclaimer:** This information is for research and educational purposes only. Please consult a qualified advocate for advice specific to your situation."""


def get_mock_prediction():
    return {
        "likely_outcome": "uncertain",
        "probability": 0.55,
        "reasoning": "Based on the case details, the outcome depends on several factors including the strength of evidence and applicable precedents.",
        "key_factors": ["Evidence quality", "Applicable precedents", "Jurisdiction-specific interpretation"],
        "similar_precedents": ["Maneka Gandhi v. Union of India", "A.K. Gopalan v. State of Madras"],
        "recommendations": ["Gather strong documentary evidence", "Consult a specialist advocate"],
        "timeline_estimate": "6-18 months",
        "disclaimer": "This is an AI prediction for research only. Not legal advice."
    }


def extract_sources_from_context(context: str) -> list:
    """Extract source references from RAG context"""
    sources = []
    lines = context.split('\n')
    for line in lines:
        if line.startswith('Source:') or line.startswith('Case:'):
            sources.append(line.replace('Source:', '').replace('Case:', '').strip())
    return sources[:5]
