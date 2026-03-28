# ⚖️ Nyaya Setu — AI-Powered Legal Intelligence Assistant

> *"न्याय सेतु" — Bridging Justice for Every Indian*

**India Tech Summit Innovate 2026 | Team ID: Xfair1002**

An AI-powered legal research platform that automates court order analysis, enables semantic case search across 1M+ Indian cases, and provides conversational Q&A in 22+ Indian languages.

---

## 🚀 Features

| Feature | Description |
|---|---|
| 📄 **Document Upload & Analysis** | Upload PDFs → AI extracts court name, parties, sections, outcome automatically |
| 🔍 **Semantic Legal Search** | Natural language queries across Indian Kanoon + local vector DB |
| 📝 **5-Format Summarization** | Appeal, Review, Client Brief, Abstract, Full Analysis |
| 🌐 **22+ Indian Languages** | Ask in Hindi, Marathi, Tamil, Telugu and more |
| 💬 **Conversational Q&A** | Chat with uploaded documents or ask general legal questions |
| 📅 **Deadline Calculator** | Auto-extract legal deadlines from court orders |
| 🎯 **Outcome Predictor** | AI predicts likely case outcome from case details |
| 🔄 **Contradiction Detector** | Compare two documents for conflicting positions |
| 🔖 **Case Library** | Bookmark cases and manage uploaded documents |
| 📊 **Analytics Dashboard** | Usage stats and system health |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **LLM** | Google Gemini 1.5 Pro & Flash |
| **Backend** | Python + FastAPI (async) |
| **Frontend** | React + Vite + Tailwind CSS |
| **Vector DB** | ChromaDB (RAG pipeline) |
| **Database** | SQLite + SQLAlchemy (async) |
| **PDF Processing** | PyMuPDF |
| **Legal Data** | Indian Kanoon API |
| **Hosting** | AWS (S3 + EC2/Lambda) |

---

## 📦 Project Structure

```
nyaya-setu/
├── backend/
│   ├── main.py                 # FastAPI app + all API routes
│   ├── database.py             # SQLAlchemy models (Document, Chat, Search)
│   ├── services/
│   │   ├── gemini_service.py   # Gemini AI: summarization, Q&A, extraction
│   │   ├── rag_service.py      # ChromaDB vector store + semantic search
│   │   ├── pdf_service.py      # PDF text extraction + chunking
│   │   └── kanoon_service.py   # Indian Kanoon API integration
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx             # Router + layout
│   │   ├── pages/
│   │   │   ├── Home.jsx        # Landing page with search
│   │   │   ├── Search.jsx      # Case search + filters
│   │   │   ├── Upload.jsx      # Document upload + analysis
│   │   │   ├── Chat.jsx        # AI chat interface
│   │   │   ├── Library.jsx     # Saved cases + documents
│   │   │   └── Analytics.jsx   # Stats + AI tools
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── CaseCard.jsx
│   │   │   ├── LanguageSelector.jsx
│   │   │   └── Skeletons.jsx
│   │   └── services/api.js     # Axios API client
│   └── package.json
└── README.md
```

---

## ⚙️ Setup Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+
- Google Gemini API Key (free at https://aistudio.google.com/app/apikey)
- Indian Kanoon API Key (optional — demo data works without it)

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY

# Run the server
python main.py
# OR: uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Backend will be available at: http://localhost:8000
API docs: http://localhost:8000/api/docs

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run dev server
npm run dev
```

Frontend will be available at: http://localhost:5173

---

## 🔑 Environment Variables

```env
# Required
GEMINI_API_KEY=your_gemini_api_key_here

# Optional (demo data works without these)
KANOON_API_KEY=your_kanoon_api_key_here

# Auto-configured (defaults work)
DATABASE_URL=sqlite+aiosqlite:///./nyaya_setu.db
CHROMA_DB_PATH=./chroma_db
UPLOAD_DIR=./uploads
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | System health check |
| `POST` | `/api/documents/upload` | Upload PDF document |
| `GET` | `/api/documents/{id}` | Get document details |
| `GET` | `/api/documents` | List all documents |
| `DELETE` | `/api/documents/{id}` | Delete document |
| `POST` | `/api/summarize` | Generate document summary |
| `POST` | `/api/search` | Semantic legal search |
| `GET` | `/api/cases/{id}` | Get case details |
| `POST` | `/api/chat` | Send chat message |
| `GET` | `/api/chat/{session_id}/history` | Get chat history |
| `POST` | `/api/predict-outcome` | Predict case outcome |
| `POST` | `/api/detect-contradictions` | Compare two documents |
| `GET` | `/api/deadlines/{doc_id}` | Extract legal deadlines |
| `POST` | `/api/saved-cases` | Save/bookmark a case |
| `GET` | `/api/saved-cases` | Get saved cases |
| `GET` | `/api/stats` | Platform statistics |

---

## 🌐 Without API Keys (Demo Mode)

The app works in **Demo Mode** without any API keys:
- Search returns curated mock Indian case law
- AI features return realistic mock responses
- All UI features are fully functional
- Add your Gemini API key to unlock real AI capabilities

---

## 🚀 Deployment (AWS)

```bash
# Backend on EC2
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000

# Frontend build
npm run build
# Upload dist/ folder to S3 static hosting or serve via nginx

# Environment: Set CORS_ORIGINS to your EC2/domain URL
```

---

## ⚖️ Disclaimer

This platform is for **research and educational purposes only**. It does not constitute legal advice. Please consult a qualified advocate for legal matters specific to your situation.

---

## 👥 Team

- **Atharva Pawar** (Team Leader)
- **Saksham Jain**
- **[Member 3]**

**India Tech Summit Innovate 2026 | Team ID: Xfair1002**
