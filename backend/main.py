"""
Nyaya Setu - Main FastAPI Application
AI-Powered Legal Intelligence Assistant
"""

import os
import uuid
import shutil
from pathlib import Path
from typing import Optional
from datetime import datetime

from fastapi import FastAPI, File, UploadFile, HTTPException, Depends, BackgroundTasks, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from dotenv import load_dotenv

from database import (
    init_db, get_db, Document, SearchQuery, ChatSession, ChatMessage, SavedCase
)
from services.gemini_service import (
    extract_document_entities, summarize_document, answer_legal_question,
    translate_to_english, translate_response, predict_case_outcome,
    calculate_deadlines, detect_contradictions, is_api_available, LANGUAGE_MAP
)
from services.pdf_service import (
    extract_text_from_pdf, chunk_document, get_document_stats
)
from services.rag_service import (
    add_document_to_rag, semantic_search, get_context_for_rag,
    add_legal_knowledge_base, get_collection_stats, delete_document_from_rag
)
from services.kanoon_service import search_cases, get_case_details

load_dotenv()

# =========================================
# App Setup
# =========================================

app = FastAPI(
    title="Nyaya Setu API",
    description="AI-Powered Legal Intelligence Assistant - Bridging Justice for Every Indian",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# CORS
cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Upload directory
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
UPLOAD_DIR.mkdir(exist_ok=True)
MAX_FILE_SIZE = int(os.getenv("MAX_FILE_SIZE_MB", "50")) * 1024 * 1024

# Serve uploads
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


# =========================================
# Pydantic Models
# =========================================

class SearchRequest(BaseModel):
    query: str
    language: str = "en"
    filters: Optional[dict] = None
    page: int = 0
    search_type: str = "hybrid"  # semantic, keyword, hybrid

class ChatRequest(BaseModel):
    message: str
    session_id: str
    language: str = "en"
    document_id: Optional[int] = None

class SummarizeRequest(BaseModel):
    document_id: int
    format_type: str = "full"
    language: str = "en"

class PredictRequest(BaseModel):
    case_details: str
    language: str = "en"

class SaveCaseRequest(BaseModel):
    case_id: str
    title: str
    court: Optional[str] = None
    date: Optional[str] = None
    summary: Optional[str] = None
    url: Optional[str] = None
    notes: Optional[str] = None
    tags: Optional[list] = None
    session_id: Optional[str] = None

class ContradictionRequest(BaseModel):
    document_id_1: int
    document_id_2: int


# =========================================
# Startup
# =========================================

@app.on_event("startup")
async def startup_event():
    await init_db()
    add_legal_knowledge_base()
    print("🚀 Nyaya Setu API started successfully!")
    print(f"📖 API Docs: http://localhost:8000/api/docs")
    print(f"🤖 Gemini AI: {'✅ Connected' if is_api_available() else '⚠️  Not configured (using mock data)'}")


# =========================================
# Health & Status
# =========================================

@app.get("/api/health")
async def health_check():
    rag_stats = get_collection_stats()
    return {
        "status": "healthy",
        "version": "1.0.0",
        "app": "Nyaya Setu",
        "ai_available": is_api_available(),
        "vector_db": rag_stats,
        "supported_languages": LANGUAGE_MAP,
        "timestamp": datetime.utcnow().isoformat()
    }


# =========================================
# Document Upload & Processing
# =========================================

@app.post("/api/documents/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    language: str = "en",
    db: AsyncSession = Depends(get_db)
):
    """Upload and process a legal document (PDF)"""
    
    # Validate file
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(400, "Only PDF files are supported")
    
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(400, f"File too large. Maximum {MAX_FILE_SIZE // (1024*1024)}MB allowed")
    
    # Save file
    file_id = str(uuid.uuid4())
    safe_name = f"{file_id}_{file.filename}"
    file_path = UPLOAD_DIR / safe_name
    
    with open(file_path, "wb") as f:
        f.write(content)
    
    # Extract text
    extraction_result = extract_text_from_pdf(str(file_path))
    
    if not extraction_result["success"]:
        raise HTTPException(500, f"Failed to extract text: {extraction_result.get('error')}")
    
    raw_text = extraction_result["full_text"]
    stats = get_document_stats(raw_text)
    
    # Create DB record
    doc = Document(
        filename=safe_name,
        original_name=file.filename,
        file_path=str(file_path),
        file_size=len(content),
        language=language,
        raw_text=raw_text,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    
    # Process in background
    background_tasks.add_task(process_document_background, doc.id, raw_text, safe_name, language, db)
    
    return {
        "success": True,
        "document_id": doc.id,
        "filename": file.filename,
        "pages": extraction_result["total_pages"],
        "word_count": stats["word_count"],
        "sections_cited": stats["sections_cited"][:10],
        "message": "Document uploaded. Processing in background..."
    }


async def process_document_background(
    doc_id: int, text: str, filename: str, language: str, db: AsyncSession
):
    """Background task: extract entities, summarize, index"""
    try:
        async with db as session:
            doc = await session.get(Document, doc_id)
            if not doc:
                return
            
            # Extract entities
            entities = await extract_document_entities(text)
            
            # Quick summary
            summary = await summarize_document(text, "abstract", language)
            
            # Calculate deadlines
            deadlines = await calculate_deadlines(text)
            
            # Update document
            doc.key_entities = {**entities, "deadlines": deadlines}
            doc.summary = summary
            doc.doc_type = entities.get("doc_type", "unknown")
            doc.court_name = entities.get("court_name", "")
            doc.case_number = entities.get("case_number", "")
            doc.judgment_date = entities.get("judgment_date", "")
            doc.judge_name = entities.get("judge_name", "")
            doc.outcome = entities.get("outcome", "")
            
            await session.commit()
            
            # Index in vector store
            chunks = chunk_document(text)
            metadata = {
                "doc_type": doc.doc_type or "document",
                "court_name": doc.court_name or "",
                "case_number": doc.case_number or "",
                "judgment_date": doc.judgment_date or "",
                "filename": filename,
                "language": language
            }
            
            success = add_document_to_rag(doc_id, chunks, metadata)
            
            if success:
                doc.is_indexed = True
                await session.commit()
            
            print(f"✅ Document {doc_id} processed successfully")
    
    except Exception as e:
        print(f"Background processing error for doc {doc_id}: {e}")


@app.get("/api/documents/{doc_id}")
async def get_document(doc_id: int, db: AsyncSession = Depends(get_db)):
    """Get document details"""
    doc = await db.get(Document, doc_id)
    if not doc:
        raise HTTPException(404, "Document not found")
    
    return {
        "id": doc.id,
        "filename": doc.original_name,
        "file_size": doc.file_size,
        "doc_type": doc.doc_type,
        "language": doc.language,
        "summary": doc.summary,
        "key_entities": doc.key_entities,
        "court_name": doc.court_name,
        "case_number": doc.case_number,
        "judgment_date": doc.judgment_date,
        "judge_name": doc.judge_name,
        "outcome": doc.outcome,
        "is_indexed": doc.is_indexed,
        "created_at": doc.created_at.isoformat() if doc.created_at else None
    }


@app.get("/api/documents")
async def list_documents(
    skip: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db)
):
    """List all uploaded documents"""
    result = await db.execute(
        select(Document).order_by(desc(Document.created_at)).offset(skip).limit(limit)
    )
    docs = result.scalars().all()
    
    return {
        "documents": [
            {
                "id": d.id,
                "filename": d.original_name,
                "doc_type": d.doc_type,
                "court_name": d.court_name,
                "case_number": d.case_number,
                "judgment_date": d.judgment_date,
                "outcome": d.outcome,
                "is_indexed": d.is_indexed,
                "created_at": d.created_at.isoformat() if d.created_at else None
            }
            for d in docs
        ],
        "total": len(docs)
    }


@app.delete("/api/documents/{doc_id}")
async def delete_document(doc_id: int, db: AsyncSession = Depends(get_db)):
    """Delete a document"""
    doc = await db.get(Document, doc_id)
    if not doc:
        raise HTTPException(404, "Document not found")
    
    # Delete file
    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)
    
    # Remove from vector store
    delete_document_from_rag(doc_id)
    
    await db.delete(doc)
    await db.commit()
    
    return {"success": True, "message": "Document deleted"}


# =========================================
# Summarization
# =========================================

@app.post("/api/summarize")
async def summarize(request: SummarizeRequest, db: AsyncSession = Depends(get_db)):
    """Generate document summary in specified format"""
    doc = await db.get(Document, request.document_id)
    if not doc:
        raise HTTPException(404, "Document not found")
    
    if not doc.raw_text:
        raise HTTPException(400, "Document text not available")
    
    summary = await summarize_document(doc.raw_text, request.format_type, request.language)
    
    return {
        "document_id": request.document_id,
        "format_type": request.format_type,
        "language": request.language,
        "summary": summary,
        "word_count": len(summary.split()),
    }


# =========================================
# Legal Search
# =========================================

@app.post("/api/search")
async def search_legal(request: SearchRequest, db: AsyncSession = Depends(get_db)):
    """Search legal cases and documents"""
    
    # Translate query if needed
    english_query = await translate_to_english(request.query, request.language)
    
    results = {"kanoon_results": None, "rag_results": None, "total": 0}
    
    # Search Kanoon (external cases)
    kanoon_data = await search_cases(
        query=english_query,
        page=request.page,
        court=request.filters.get("court") if request.filters else None,
        from_date=request.filters.get("from_date") if request.filters else None,
        to_date=request.filters.get("to_date") if request.filters else None,
    )
    results["kanoon_results"] = kanoon_data
    
    # Semantic search in local vector store
    rag_results = semantic_search(
        query=english_query,
        n_results=5,
        filters=request.filters
    )
    results["rag_results"] = rag_results
    results["total"] = kanoon_data.get("total", 0) + len(rag_results)
    results["translated_query"] = english_query if english_query != request.query else None
    
    # Save search to history
    search_record = SearchQuery(
        query=request.query,
        query_language=request.language,
        translated_query=english_query if english_query != request.query else None,
        filters=request.filters,
        results_count=results["total"],
        search_type=request.search_type
    )
    db.add(search_record)
    await db.commit()
    
    return results


@app.get("/api/cases/{case_id}")
async def get_case(case_id: str):
    """Get full case details"""
    case = await get_case_details(case_id)
    return case


# =========================================
# Chat / Q&A
# =========================================

@app.post("/api/chat")
async def chat(request: ChatRequest, db: AsyncSession = Depends(get_db)):
    """Chat with the legal AI assistant"""
    
    # Get or create session
    session_result = await db.execute(
        select(ChatSession).where(ChatSession.session_id == request.session_id)
    )
    chat_session = session_result.scalar_one_or_none()
    
    if not chat_session:
        chat_session = ChatSession(
            session_id=request.session_id,
            document_id=request.document_id,
            language=request.language,
            title=request.message[:50] + "..." if len(request.message) > 50 else request.message
        )
        db.add(chat_session)
        await db.commit()
    
    # Get chat history
    history_result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == request.session_id)
        .order_by(ChatMessage.created_at)
        .limit(20)
    )
    history = [
        {"role": m.role, "content": m.content}
        for m in history_result.scalars().all()
    ]
    
    # Get document text if provided
    doc_text = None
    if request.document_id:
        doc = await db.get(Document, request.document_id)
        if doc:
            doc_text = doc.raw_text
    
    # Translate question to English for RAG
    english_question = await translate_to_english(request.message, request.language)
    
    # Get RAG context
    context = get_context_for_rag(
        english_question,
        n_results=5,
        document_id=request.document_id
    )
    
    # Get AI answer
    response = await answer_legal_question(
        question=english_question,
        context=context,
        chat_history=history,
        document_text=doc_text,
        language=request.language
    )
    
    # Save messages
    user_msg = ChatMessage(
        session_id=request.session_id,
        role="user",
        content=request.message,
        language=request.language
    )
    
    assistant_msg = ChatMessage(
        session_id=request.session_id,
        role="assistant",
        content=response["answer"],
        language=request.language,
        sources=response.get("sources", [])
    )
    
    db.add(user_msg)
    db.add(assistant_msg)
    await db.commit()
    
    return {
        "answer": response["answer"],
        "sources": response.get("sources", []),
        "confidence": response.get("confidence", 0),
        "session_id": request.session_id
    }


@app.get("/api/chat/{session_id}/history")
async def get_chat_history(session_id: str, db: AsyncSession = Depends(get_db)):
    """Get chat history for a session"""
    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at)
    )
    messages = result.scalars().all()
    
    return {
        "session_id": session_id,
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "sources": m.sources,
                "created_at": m.created_at.isoformat() if m.created_at else None
            }
            for m in messages
        ]
    }


@app.get("/api/chat/sessions/list")
async def list_chat_sessions(db: AsyncSession = Depends(get_db)):
    """List all chat sessions"""
    result = await db.execute(
        select(ChatSession).order_by(desc(ChatSession.created_at)).limit(50)
    )
    sessions = result.scalars().all()
    
    return {
        "sessions": [
            {
                "session_id": s.session_id,
                "title": s.title,
                "document_id": s.document_id,
                "language": s.language,
                "created_at": s.created_at.isoformat() if s.created_at else None
            }
            for s in sessions
        ]
    }


# =========================================
# AI Features
# =========================================

@app.post("/api/predict-outcome")
async def predict_outcome(request: PredictRequest):
    """Predict case outcome based on details"""
    prediction = await predict_case_outcome(request.case_details)
    
    if request.language != "en":
        prediction["reasoning"] = await translate_response(prediction["reasoning"], request.language)
        prediction["recommendations"] = [
            await translate_response(r, request.language)
            for r in prediction.get("recommendations", [])
        ]
    
    return prediction


@app.post("/api/detect-contradictions")
async def detect_doc_contradictions(
    request: ContradictionRequest,
    db: AsyncSession = Depends(get_db)
):
    """Detect contradictions between two documents"""
    doc1 = await db.get(Document, request.document_id_1)
    doc2 = await db.get(Document, request.document_id_2)
    
    if not doc1 or not doc2:
        raise HTTPException(404, "One or both documents not found")
    
    result = await detect_contradictions(
        doc1.raw_text or "",
        doc2.raw_text or ""
    )
    
    return {
        "document_1": {"id": doc1.id, "name": doc1.original_name},
        "document_2": {"id": doc2.id, "name": doc2.original_name},
        "analysis": result
    }


@app.get("/api/deadlines/{doc_id}")
async def get_deadlines(doc_id: int, db: AsyncSession = Depends(get_db)):
    """Extract legal deadlines from document"""
    doc = await db.get(Document, doc_id)
    if not doc:
        raise HTTPException(404, "Document not found")
    
    # Check if already calculated
    if doc.key_entities and "deadlines" in doc.key_entities:
        return {"document_id": doc_id, "deadlines": doc.key_entities["deadlines"]}
    
    deadlines = await calculate_deadlines(doc.raw_text or "")
    return {"document_id": doc_id, "deadlines": deadlines}


# =========================================
# Saved Cases
# =========================================

@app.post("/api/saved-cases")
async def save_case(request: SaveCaseRequest, db: AsyncSession = Depends(get_db)):
    """Save/bookmark a case"""
    saved = SavedCase(
        case_id=request.case_id,
        title=request.title,
        court=request.court,
        date=request.date,
        summary=request.summary,
        url=request.url,
        notes=request.notes,
        tags=request.tags,
        session_id=request.session_id
    )
    db.add(saved)
    await db.commit()
    await db.refresh(saved)
    
    return {"success": True, "id": saved.id, "message": "Case saved successfully"}


@app.get("/api/saved-cases")
async def get_saved_cases(db: AsyncSession = Depends(get_db)):
    """Get all saved cases"""
    result = await db.execute(
        select(SavedCase).order_by(desc(SavedCase.created_at))
    )
    cases = result.scalars().all()
    
    return {
        "cases": [
            {
                "id": c.id,
                "case_id": c.case_id,
                "title": c.title,
                "court": c.court,
                "date": c.date,
                "summary": c.summary,
                "url": c.url,
                "notes": c.notes,
                "tags": c.tags,
                "created_at": c.created_at.isoformat() if c.created_at else None
            }
            for c in cases
        ]
    }


@app.delete("/api/saved-cases/{case_id}")
async def delete_saved_case(case_id: int, db: AsyncSession = Depends(get_db)):
    """Remove a saved case"""
    result = await db.execute(select(SavedCase).where(SavedCase.id == case_id))
    case = result.scalar_one_or_none()
    if not case:
        raise HTTPException(404, "Saved case not found")
    
    await db.delete(case)
    await db.commit()
    return {"success": True}


# =========================================
# Search History
# =========================================

@app.get("/api/search-history")
async def get_search_history(limit: int = 20, db: AsyncSession = Depends(get_db)):
    """Get recent search history"""
    result = await db.execute(
        select(SearchQuery).order_by(desc(SearchQuery.created_at)).limit(limit)
    )
    queries = result.scalars().all()
    
    return {
        "history": [
            {
                "id": q.id,
                "query": q.query,
                "language": q.query_language,
                "results_count": q.results_count,
                "created_at": q.created_at.isoformat() if q.created_at else None
            }
            for q in queries
        ]
    }


# =========================================
# Stats Dashboard
# =========================================

@app.get("/api/stats")
async def get_stats(db: AsyncSession = Depends(get_db)):
    """Get platform statistics"""
    from sqlalchemy import func
    
    doc_count = await db.execute(select(func.count(Document.id)))
    search_count = await db.execute(select(func.count(SearchQuery.id)))
    chat_count = await db.execute(select(func.count(ChatMessage.id)))
    saved_count = await db.execute(select(func.count(SavedCase.id)))
    rag_stats = get_collection_stats()
    
    return {
        "documents_uploaded": doc_count.scalar() or 0,
        "total_searches": search_count.scalar() or 0,
        "chat_messages": chat_count.scalar() or 0,
        "saved_cases": saved_count.scalar() or 0,
        "indexed_chunks": rag_stats.get("total_chunks", 0),
        "ai_status": "active" if is_api_available() else "demo_mode",
        "supported_languages": len(LANGUAGE_MAP)
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
