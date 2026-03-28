import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Send, MessageSquare, Scale, RefreshCw, Plus, Clock,
  ChevronRight, Loader2, User, Bot, ExternalLink, Info
} from 'lucide-react'
import { sendChatMessage, getChatHistory, listChatSessions, listDocuments } from '../services/api'
import LanguageSelector from '../components/LanguageSelector'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import { v4 as uuidv4 } from 'uuid'

const QUICK_QUESTIONS = [
  "What are the fundamental rights under Indian Constitution?",
  "How do I file a consumer complaint?",
  "Explain Section 498A IPC",
  "What is habeas corpus?",
  "How to challenge police custody?",
  "What is the difference between bail and anticipatory bail?",
]

// Simple UUID fallback
const generateId = () => Math.random().toString(36).substr(2, 9) + Date.now().toString(36)

export default function ChatPage() {
  const [searchParams] = useSearchParams()
  const preloadDocId = searchParams.get('docId')

  const [sessionId] = useState(() => generateId())
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [language, setLanguage] = useState('en')
  const [loading, setLoading] = useState(false)
  const [sessions, setSessions] = useState([])
  const [documents, setDocuments] = useState([])
  const [selectedDocId, setSelectedDocId] = useState(preloadDocId ? parseInt(preloadDocId) : null)
  const [showSessions, setShowSessions] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    loadSessions()
    loadDocuments()
    
    // Welcome message
    setMessages([{
      id: 1,
      role: 'assistant',
      content: `# Namaste! I'm Nyaya Setu AI ⚖️

I'm your AI-powered Indian legal assistant. I can help you with:

**Legal Research** — Search and explain Indian laws, IPC sections, and court judgments

**Document Analysis** — Upload a court order and ask me questions about it

**Rights & Remedies** — Understand your legal rights and available remedies

**Case Analysis** — Get explanations of legal concepts in simple language

${preloadDocId ? `\n📄 **Document loaded** (ID: ${preloadDocId}) — Ask me anything about it!\n` : ''}

What legal question can I help you with today?

---
*⚠️ Disclaimer: This is for research & educational purposes only. Not legal advice. Consult a qualified advocate for specific situations.*`,
      sources: [],
    }])
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadSessions = async () => {
    try {
      const data = await listChatSessions()
      setSessions(data.sessions || [])
    } catch {}
  }

  const loadDocuments = async () => {
    try {
      const data = await listDocuments()
      setDocuments(data.documents || [])
    } catch {}
  }

  const handleSend = async (messageText = null) => {
    const text = messageText || input.trim()
    if (!text || loading) return

    setInput('')
    const userMsg = { id: Date.now(), role: 'user', content: text }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const response = await sendChatMessage(text, sessionId, language, selectedDocId)
      
      const assistantMsg = {
        id: Date.now() + 1,
        role: 'assistant',
        content: response.answer,
        sources: response.sources || [],
        confidence: response.confidence,
      }
      setMessages(prev => [...prev, assistantMsg])
    } catch (err) {
      const errorMsg = {
        id: Date.now() + 1,
        role: 'assistant',
        content: '⚠️ Sorry, I encountered an error. Please try again or check if the backend is running.',
      }
      setMessages(prev => [...prev, errorMsg])
      toast.error('Chat error: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const startNewChat = () => {
    setMessages([{
      id: 1,
      role: 'assistant',
      content: 'New conversation started. How can I help you with legal research today?',
      sources: [],
    }])
  }

  return (
    <div className="h-screen pt-16 flex bg-legal-bg">
      {/* Sidebar */}
      <div className="w-64 border-r border-legal-border bg-legal-surface flex-col hidden md:flex">
        {/* New Chat */}
        <div className="p-4 border-b border-legal-border">
          <button onClick={startNewChat} className="btn-primary w-full flex items-center justify-center gap-2 py-2.5">
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        {/* Document selector */}
        <div className="p-4 border-b border-legal-border">
          <p className="text-xs text-legal-muted font-medium uppercase tracking-wide mb-2">Document Context</p>
          <select
            value={selectedDocId || ''}
            onChange={e => setSelectedDocId(e.target.value ? parseInt(e.target.value) : null)}
            className="input-field text-sm py-2"
          >
            <option value="">General Legal Q&A</option>
            {documents.map(doc => (
              <option key={doc.id} value={doc.id}>
                {doc.filename?.substring(0, 30)}...
              </option>
            ))}
          </select>
          {selectedDocId && (
            <p className="text-xs text-gold-400 mt-1.5 flex items-center gap-1">
              <Info className="w-3 h-3" />
              AI will answer based on this document
            </p>
          )}
        </div>

        {/* Language */}
        <div className="p-4 border-b border-legal-border">
          <p className="text-xs text-legal-muted font-medium uppercase tracking-wide mb-2">Language</p>
          <LanguageSelector value={language} onChange={setLanguage} />
        </div>

        {/* Quick Questions */}
        <div className="p-4 flex-1 overflow-y-auto">
          <p className="text-xs text-legal-muted font-medium uppercase tracking-wide mb-2">Quick Questions</p>
          <div className="space-y-1">
            {QUICK_QUESTIONS.map((q, i) => (
              <button
                key={i}
                onClick={() => handleSend(q)}
                className="w-full text-left text-xs text-legal-muted hover:text-legal-text px-2 py-2 rounded-lg hover:bg-legal-card transition-colors flex items-start gap-1.5"
              >
                <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0 text-gold-400" />
                <span>{q}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-legal-border bg-legal-surface/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gold-500/15 border border-gold-500/30 flex items-center justify-center">
              <Scale className="w-4 h-4 text-gold-400" />
            </div>
            <div>
              <h2 className="font-medium text-legal-text text-sm">Nyaya Setu AI</h2>
              <p className="text-xs text-legal-muted">Indian Legal Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-legal-muted">Online</span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 animate-fade-up ${msg.role === 'user' ? 'justify-end' : ''}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-lg bg-gold-500/15 border border-gold-500/30 flex items-center justify-center flex-shrink-0 mt-1">
                    <Scale className="w-4 h-4 text-gold-400" />
                  </div>
                )}

                <div className={`max-w-[80%] ${msg.role === 'user' ? 'order-first' : ''}`}>
                  <div className={`rounded-2xl px-5 py-4 ${
                    msg.role === 'user'
                      ? 'bg-gold-500/15 border border-gold-500/20 text-legal-text ml-auto'
                      : 'bg-legal-card border border-legal-border'
                  }`}>
                    {msg.role === 'user' ? (
                      <p className="text-sm">{msg.content}</p>
                    ) : (
                      <div className="prose-legal text-sm">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>

                  {/* Sources */}
                  {msg.sources?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.sources.map((src, i) => (
                        <span key={i} className="text-xs bg-legal-surface border border-legal-border text-legal-muted px-2 py-0.5 rounded-full">
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Confidence */}
                  {msg.confidence && msg.role === 'assistant' && (
                    <p className="text-xs text-legal-muted mt-1.5 ml-1">
                      Confidence: {Math.round(msg.confidence * 100)}%
                    </p>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center flex-shrink-0 mt-1">
                    <User className="w-4 h-4 text-indigo-400" />
                  </div>
                )}
              </div>
            ))}

            {/* Loading */}
            {loading && (
              <div className="flex gap-3 animate-fade-in">
                <div className="w-8 h-8 rounded-lg bg-gold-500/15 border border-gold-500/30 flex items-center justify-center flex-shrink-0">
                  <Scale className="w-4 h-4 text-gold-400" />
                </div>
                <div className="bg-legal-card border border-legal-border rounded-2xl px-5 py-4">
                  <div className="flex items-center gap-2 text-sm text-legal-muted">
                    <Loader2 className="w-4 h-4 animate-spin text-gold-400" />
                    Analyzing legal sources...
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-legal-border p-4 bg-legal-surface/50">
          <div className="max-w-3xl mx-auto">
            <div className="flex gap-3 items-end">
              <div className="flex-1 relative">
                <textarea
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a legal question... (Press Enter to send, Shift+Enter for new line)"
                  rows={1}
                  className="input-field resize-none py-3 pr-4 min-h-[48px] max-h-32 overflow-y-auto"
                  style={{ height: 'auto' }}
                  onInput={e => {
                    e.target.style.height = 'auto'
                    e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px'
                  }}
                />
              </div>
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || loading}
                className="btn-primary w-12 h-12 rounded-xl flex items-center justify-center p-0 flex-shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </div>
            <p className="text-xs text-legal-muted mt-2 text-center">
              ⚖️ For research purposes only. Not legal advice.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
