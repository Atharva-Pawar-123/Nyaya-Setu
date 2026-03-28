#!/bin/bash
# Nyaya Setu - Quick Setup Script

echo "⚖️  Setting up Nyaya Setu - AI Legal Intelligence Assistant"
echo "============================================================"

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 not found. Please install Python 3.11+"
    exit 1
fi

# Check Node
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 18+"
    exit 1
fi

echo "✅ Python and Node.js found"

# Backend setup
echo ""
echo "📦 Setting up Backend..."
cd backend

if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo "✅ Virtual environment created"
fi

source venv/bin/activate 2>/dev/null || . venv/Scripts/activate 2>/dev/null

pip install -r requirements.txt -q
echo "✅ Backend dependencies installed"

if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "⚠️  Created .env file. Please add your GEMINI_API_KEY!"
fi

# Create required directories
mkdir -p uploads chroma_db
echo "✅ Directories created"

cd ..

# Frontend setup
echo ""
echo "📦 Setting up Frontend..."
cd frontend

npm install --silent
echo "✅ Frontend dependencies installed"

cd ..

echo ""
echo "============================================================"
echo "✅ Setup Complete!"
echo ""
echo "To start the application:"
echo ""
echo "  1. Add your Gemini API key to backend/.env:"
echo "     GEMINI_API_KEY=your_key_here"
echo ""
echo "  2. Start Backend:"
echo "     cd backend && source venv/bin/activate && python main.py"
echo ""
echo "  3. Start Frontend (new terminal):"
echo "     cd frontend && npm run dev"
echo ""
echo "  4. Open: http://localhost:5173"
echo ""
echo "  📖 API Docs: http://localhost:8000/api/docs"
echo ""
echo "⚖️  Nyaya Setu — Bridging Justice for Every Indian"
