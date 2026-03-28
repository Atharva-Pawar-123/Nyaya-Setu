"""
Nyaya Setu - Indian Kanoon API Service
Searches Indian case law database
"""

import os
import httpx
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

KANOON_API_KEY = os.getenv("KANOON_API_KEY", "")
KANOON_BASE_URL = "https://api.indiankanoon.org"


def is_kanoon_available() -> bool:
    return bool(KANOON_API_KEY and KANOON_API_KEY != "your_kanoon_api_key_here")


async def search_cases(
    query: str,
    page: int = 0,
    doc_type: Optional[str] = None,
    court: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
) -> dict:
    """Search Indian Kanoon for cases"""
    
    if not is_kanoon_available():
        return get_mock_search_results(query)
    
    params = {
        "formInput": query,
        "pagenum": page,
    }
    
    if doc_type:
        params["doctypes"] = doc_type
    if court:
        params["courts"] = court
    if from_date:
        params["fromdate"] = from_date
    if to_date:
        params["todate"] = to_date
    
    headers = {
        "Authorization": f"Token {KANOON_API_KEY}",
        "Content-Type": "application/json"
    }
    
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{KANOON_BASE_URL}/search/",
                params=params,
                headers=headers
            )
            
            if response.status_code == 200:
                data = response.json()
                return format_kanoon_results(data, query)
            else:
                return get_mock_search_results(query)
    
    except Exception as e:
        print(f"Kanoon API error: {e}")
        return get_mock_search_results(query)


async def get_case_details(doc_id: str) -> dict:
    """Get full details of a specific case"""
    
    if not is_kanoon_available():
        return get_mock_case_detail(doc_id)
    
    headers = {
        "Authorization": f"Token {KANOON_API_KEY}",
        "Content-Type": "application/json"
    }
    
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                f"{KANOON_BASE_URL}/doc/{doc_id}/",
                headers=headers
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                return get_mock_case_detail(doc_id)
    
    except Exception as e:
        print(f"Kanoon case detail error: {e}")
        return get_mock_case_detail(doc_id)


def format_kanoon_results(data: dict, query: str) -> dict:
    """Format Kanoon API response"""
    docs = data.get("docs", [])
    formatted_docs = []
    
    for doc in docs:
        formatted_docs.append({
            "id": doc.get("tid", ""),
            "title": doc.get("title", "Unknown Case"),
            "court": doc.get("docsource", ""),
            "date": doc.get("publishdate", ""),
            "excerpt": doc.get("headline", "")[:500] if doc.get("headline") else "",
            "url": f"https://indiankanoon.org/doc/{doc.get('tid', '')}/",
            "relevance_score": doc.get("score", 0),
            "doc_type": doc.get("doctype", "judgment"),
            "citations": doc.get("numcitedby", 0),
            "author": doc.get("author", ""),
        })
    
    return {
        "total": data.get("total", len(formatted_docs)),
        "page": data.get("current_page", 0),
        "results": formatted_docs,
        "query": query,
        "source": "Indian Kanoon"
    }


# ============ Mock Data ============

def get_mock_search_results(query: str) -> dict:
    """Return realistic mock search results when API not configured"""
    mock_cases = [
        {
            "id": "mock_001",
            "title": "Shreya Singhal vs Union of India",
            "court": "Supreme Court of India",
            "date": "24/03/2015",
            "excerpt": f"Landmark case related to freedom of speech on the internet. The Supreme Court struck down Section 66A of the IT Act as unconstitutional. Relevant to query: '{query[:50]}'",
            "url": "https://indiankanoon.org/doc/110813550/",
            "relevance_score": 0.94,
            "doc_type": "judgment",
            "citations": 1247,
            "author": "J. Chelameswar, Rohinton Fali Nariman"
        },
        {
            "id": "mock_002",
            "title": "Maneka Gandhi vs Union of India",
            "court": "Supreme Court of India",
            "date": "25/01/1978",
            "excerpt": f"Landmark case expanding scope of Article 21 (Right to life and personal liberty). Established that procedure must be fair, just and reasonable. Query match: '{query[:50]}'",
            "url": "https://indiankanoon.org/doc/1766147/",
            "relevance_score": 0.89,
            "doc_type": "judgment",
            "citations": 8934,
            "author": "M.H. Beg, Y.V. Chandrachud"
        },
        {
            "id": "mock_003",
            "title": "K.S. Puttaswamy vs Union of India",
            "court": "Supreme Court of India",
            "date": "24/08/2017",
            "excerpt": f"Nine-judge Constitution bench unanimously held that right to privacy is a fundamental right under Article 21. Relevant to: '{query[:50]}'",
            "url": "https://indiankanoon.org/doc/91938676/",
            "relevance_score": 0.85,
            "doc_type": "judgment",
            "citations": 2103,
            "author": "D.Y. Chandrachud, J.S. Khehar"
        },
        {
            "id": "mock_004",
            "title": "State of Maharashtra vs Madhulkar Narain",
            "court": "High Court of Bombay",
            "date": "12/08/2021",
            "excerpt": f"Case involving criminal law and constitutional rights. The High Court examined the scope of police powers and fundamental rights. Related to: '{query[:50]}'",
            "url": "https://indiankanoon.org/doc/mock004/",
            "relevance_score": 0.79,
            "doc_type": "judgment",
            "citations": 45,
            "author": "Justice A.S. Chandurkar"
        },
        {
            "id": "mock_005",
            "title": "Indira Sawhney vs Union of India",
            "court": "Supreme Court of India",
            "date": "16/11/1992",
            "excerpt": f"Landmark Mandal Commission case on OBC reservations. Upheld 27% reservation for OBCs but struck down 10% for economically weaker sections. Query: '{query[:50]}'",
            "url": "https://indiankanoon.org/doc/1363234/",
            "relevance_score": 0.76,
            "doc_type": "judgment",
            "citations": 5621,
            "author": "M.H. Kania, M.N. Venkatachaliah"
        },
    ]
    
    return {
        "total": 1247,
        "page": 0,
        "results": mock_cases,
        "query": query,
        "source": "Demo Data (Configure Kanoon API for real results)",
        "is_mock": True
    }


def get_mock_case_detail(doc_id: str) -> dict:
    return {
        "id": doc_id,
        "title": "Sample Case - Ramesh Kumar vs State of Maharashtra",
        "court": "High Court of Bombay",
        "date": "15/01/2024",
        "bench": "Justice A.B. Sharma, Justice C.D. Verma",
        "petitioner": "Ramesh Kumar",
        "respondent": "State of Maharashtra",
        "doc_type": "judgment",
        "full_text": """IN THE HIGH COURT OF BOMBAY
        
WRIT PETITION NO. 1234 OF 2024

IN THE MATTER OF:
Ramesh Kumar ... Petitioner
vs
State of Maharashtra ... Respondent

CORAM: HON'BLE JUSTICE A.B. SHARMA

JUDGMENT DATED: 15TH JANUARY, 2024

1. The petitioner has challenged the order dated 01.06.2023 passed by the authorities.

2. The court finds merit in the petitioner's contentions regarding violation of natural justice principles.

3. For the reasons stated above, the writ petition is allowed. The impugned order is set aside.

ORDER: The respondent authorities are directed to pass fresh orders within 8 weeks after giving petitioner adequate opportunity of hearing.

J. A.B. SHARMA""",
        "citations": 12,
        "legal_sections": ["Article 226", "Article 21", "Section 161 CrPC"],
        "url": f"https://indiankanoon.org/doc/{doc_id}/"
    }
