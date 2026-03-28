"""
Nyaya Setu - RAG (Retrieval Augmented Generation) Service
Vector storage and semantic search using ChromaDB
"""

import os
import uuid
from typing import Optional
import chromadb
from chromadb.config import Settings
from dotenv import load_dotenv

load_dotenv()

CHROMA_DB_PATH = os.getenv("CHROMA_DB_PATH", "./chroma_db")

# Initialize ChromaDB client
_client = None
_collection = None


def get_chroma_client():
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(
            path=CHROMA_DB_PATH,
            settings=Settings(anonymized_telemetry=False)
        )
    return _client


def get_collection():
    global _collection
    if _collection is None:
        client = get_chroma_client()
        _collection = client.get_or_create_collection(
            name="nyaya_setu_legal_docs",
            metadata={"hnsw:space": "cosine"}
        )
    return _collection


def add_document_to_rag(
    document_id: int,
    chunks: list,
    metadata: dict
) -> bool:
    """Add document chunks to vector store"""
    try:
        collection = get_collection()
        
        texts = []
        ids = []
        metadatas = []
        
        for chunk in chunks:
            chunk_id = f"doc_{document_id}_chunk_{chunk['chunk_id']}"
            texts.append(chunk['text'])
            ids.append(chunk_id)
            metadatas.append({
                "document_id": str(document_id),
                "chunk_id": str(chunk['chunk_id']),
                "doc_type": metadata.get("doc_type", "unknown"),
                "court_name": metadata.get("court_name", ""),
                "case_number": metadata.get("case_number", ""),
                "judgment_date": metadata.get("judgment_date", ""),
                "filename": metadata.get("filename", ""),
                "language": metadata.get("language", "en"),
            })
        
        # Add in batches of 100
        batch_size = 100
        for i in range(0, len(texts), batch_size):
            collection.add(
                documents=texts[i:i+batch_size],
                ids=ids[i:i+batch_size],
                metadatas=metadatas[i:i+batch_size]
            )
        
        return True
    except Exception as e:
        print(f"RAG indexing error: {e}")
        return False


def semantic_search(
    query: str,
    n_results: int = 10,
    filters: Optional[dict] = None
) -> list:
    """Semantic search across all indexed documents"""
    try:
        collection = get_collection()
        
        where_clause = {}
        if filters:
            if filters.get("doc_type"):
                where_clause["doc_type"] = filters["doc_type"]
            if filters.get("court_name"):
                where_clause["court_name"] = {"$contains": filters["court_name"]}
        
        query_params = {
            "query_texts": [query],
            "n_results": min(n_results, max(1, collection.count())),
            "include": ["documents", "metadatas", "distances"]
        }
        
        if where_clause:
            query_params["where"] = where_clause
        
        results = collection.query(**query_params)
        
        formatted = []
        if results and results.get('documents'):
            docs = results['documents'][0]
            metas = results['metadatas'][0]
            distances = results['distances'][0]
            
            for doc, meta, dist in zip(docs, metas, distances):
                relevance_score = 1 - dist  # Convert distance to similarity
                if relevance_score > 0.3:  # Threshold
                    formatted.append({
                        "text": doc,
                        "metadata": meta,
                        "relevance_score": round(relevance_score, 3),
                        "document_id": meta.get("document_id"),
                        "court_name": meta.get("court_name", ""),
                        "case_number": meta.get("case_number", ""),
                        "doc_type": meta.get("doc_type", ""),
                    })
        
        return formatted
    
    except Exception as e:
        print(f"Semantic search error: {e}")
        return []


def get_context_for_rag(query: str, n_results: int = 5, document_id: Optional[int] = None) -> str:
    """Get relevant context for RAG query answering"""
    try:
        collection = get_collection()
        
        where_clause = {}
        if document_id:
            where_clause["document_id"] = str(document_id)
        
        query_params = {
            "query_texts": [query],
            "n_results": min(n_results, max(1, collection.count())),
            "include": ["documents", "metadatas", "distances"]
        }
        
        if where_clause:
            query_params["where"] = where_clause
        
        results = collection.query(**query_params)
        
        context_parts = []
        if results and results.get('documents'):
            for doc, meta in zip(results['documents'][0], results['metadatas'][0]):
                case_ref = f"Case: {meta.get('case_number', 'Unknown')} | Court: {meta.get('court_name', 'Unknown')}"
                context_parts.append(f"{case_ref}\n{doc}")
        
        return "\n\n---\n\n".join(context_parts)
    
    except Exception as e:
        print(f"RAG context error: {e}")
        return ""


def add_legal_knowledge_base():
    """Add predefined Indian legal knowledge to the vector store"""
    try:
        collection = get_collection()
        
        # Check if already populated
        if collection.count() > 0:
            return
        
        legal_knowledge = [
            {
                "id": "kb_ipc_302",
                "text": "Section 302 IPC - Punishment for Murder: Whoever commits murder shall be punished with death, or imprisonment for life, and shall also be liable to fine. Murder is defined under Section 300 IPC where culpable homicide amounts to murder.",
                "metadata": {"doc_type": "statute", "court_name": "", "case_number": "IPC Section 302", "judgment_date": "", "filename": "IPC", "language": "en"}
            },
            {
                "id": "kb_ipc_420",
                "text": "Section 420 IPC - Cheating and dishonestly inducing delivery of property: Whoever cheats and thereby dishonestly induces the person deceived to deliver any property to any person, or to make, alter or destroy the whole or any part of a valuable security shall be punished with imprisonment of either description for a term which may extend to seven years.",
                "metadata": {"doc_type": "statute", "court_name": "", "case_number": "IPC Section 420", "judgment_date": "", "filename": "IPC", "language": "en"}
            },
            {
                "id": "kb_article_21",
                "text": "Article 21 - Protection of life and personal liberty: No person shall be deprived of his life or personal liberty except according to procedure established by law. The Supreme Court has interpreted Article 21 broadly to include right to live with dignity, right to education, right to health, right to privacy, and right to a clean environment.",
                "metadata": {"doc_type": "statute", "court_name": "Supreme Court", "case_number": "Article 21 Constitution", "judgment_date": "", "filename": "Constitution", "language": "en"}
            },
            {
                "id": "kb_article_226",
                "text": "Article 226 - Power of High Courts to issue certain writs: Every High Court shall have powers to issue writs including habeas corpus, mandamus, prohibition, quo warranto and certiorari to any person or authority within its territorial jurisdiction for enforcement of fundamental rights and for any other purpose.",
                "metadata": {"doc_type": "statute", "court_name": "High Court", "case_number": "Article 226 Constitution", "judgment_date": "", "filename": "Constitution", "language": "en"}
            },
            {
                "id": "kb_crpc_161",
                "text": "Section 161 CrPC - Examination of witnesses by police: Any police officer making an investigation may examine orally any person supposed to be acquainted with the facts and circumstances of the case. Such person shall be bound to answer truly all questions relating to such case put to him by such officer.",
                "metadata": {"doc_type": "statute", "court_name": "", "case_number": "CrPC Section 161", "judgment_date": "", "filename": "CrPC", "language": "en"}
            },
            {
                "id": "kb_consumer_protection",
                "text": "Consumer Protection Act 2019: A consumer can file complaint against defective goods, deficient services, unfair trade practices or restrictive trade practices. Consumer Dispute Redressal Commission at District level handles claims up to Rs 1 crore, State Commission up to Rs 10 crore, and National Commission for higher amounts.",
                "metadata": {"doc_type": "statute", "court_name": "", "case_number": "Consumer Protection Act 2019", "judgment_date": "", "filename": "Consumer Protection Act", "language": "en"}
            },
            {
                "id": "kb_rti",
                "text": "Right to Information Act 2005: Every citizen has the right to request information from public authorities. The authority must respond within 30 days. If denied, applicant can file first appeal with the appellate authority within 30 days, and second appeal with Information Commission within 90 days.",
                "metadata": {"doc_type": "statute", "court_name": "", "case_number": "RTI Act 2005", "judgment_date": "", "filename": "RTI Act", "language": "en"}
            },
            {
                "id": "kb_property_dispute",
                "text": "Property disputes in India are governed by Transfer of Property Act 1882, Specific Relief Act 1963, and Registration Act 1908. For land disputes, parties can approach Civil Court. Adverse possession requires 12 years continuous possession for private land and 30 years for government land under Limitation Act.",
                "metadata": {"doc_type": "legal_guide", "court_name": "Civil Court", "case_number": "Property Law", "judgment_date": "", "filename": "Property Law Guide", "language": "en"}
            },
            {
                "id": "kb_domestic_violence",
                "text": "Protection of Women from Domestic Violence Act 2005: Women facing domestic violence can approach Magistrate Court for protection order, residence order, monetary relief and custody order. They can also seek help from Protection Officer. Domestic violence includes physical, sexual, verbal, emotional and economic abuse.",
                "metadata": {"doc_type": "statute", "court_name": "Magistrate Court", "case_number": "DV Act 2005", "judgment_date": "", "filename": "DV Act", "language": "en"}
            },
            {
                "id": "kb_bail",
                "text": "Bail in India under CrPC: Bailable offences (Schedule I Part II) give right to bail. For non-bailable offences under Section 437, Magistrate may grant bail unless there are reasonable grounds for believing accused committed offense punishable with death or life imprisonment. Session Court and High Court have wider powers under Section 439.",
                "metadata": {"doc_type": "legal_guide", "court_name": "", "case_number": "Bail Law CrPC", "judgment_date": "", "filename": "Bail Guide", "language": "en"}
            },
        ]
        
        texts = [item["text"] for item in legal_knowledge]
        ids = [item["id"] for item in legal_knowledge]
        metadatas = [item["metadata"] for item in legal_knowledge]
        
        collection.add(documents=texts, ids=ids, metadatas=metadatas)
        print(f"✅ Added {len(legal_knowledge)} legal knowledge entries to vector store")
    
    except Exception as e:
        print(f"Knowledge base init error: {e}")


def get_collection_stats() -> dict:
    try:
        collection = get_collection()
        return {"total_chunks": collection.count(), "status": "healthy"}
    except Exception as e:
        return {"total_chunks": 0, "status": "error", "error": str(e)}


def delete_document_from_rag(document_id: int) -> bool:
    try:
        collection = get_collection()
        # Get all chunks for this document
        results = collection.get(where={"document_id": str(document_id)})
        if results and results.get("ids"):
            collection.delete(ids=results["ids"])
        return True
    except Exception as e:
        print(f"Delete from RAG error: {e}")
        return False
