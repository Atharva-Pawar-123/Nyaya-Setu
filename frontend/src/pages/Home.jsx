import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Scale, Search, Upload, MessageSquare, Shield, Globe, Zap,
  ArrowRight, BookOpen, Brain, ChevronRight, Star, TrendingUp
} from 'lucide-react'
import { checkHealth, getStats } from '../services/api'
import LanguageSelector from '../components/LanguageSelector'

const EXAMPLE_QUERIES = [
  "What are my rights if police arrest me without warrant?",
  "How to file a complaint against employer for non-payment?",
  "पुलिस बिना वारंट गिरफ्तार करे तो क्या करें?",
  "किरायेदार को कब बेदखल किया जा सकता है?",
  "Consumer complaint procedure against defective product",
  "How to challenge an unfair court order?",
]

const FEATURES = [
  {
    icon: Brain,
    title: "AI-Powered Analysis",
    desc: "Gemini 1.5 Pro analyzes entire court orders, extracts key entities, and provides structured summaries in seconds.",
    color: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20"
  },
  {
    icon: Search,
    title: "Semantic Legal Search",
    desc: "Search 1M+ Indian cases using natural language. Our RAG pipeline understands legal meaning, not just keywords.",
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20"
  },
  {
    icon: Globe,
    title: "22+ Indian Languages",
    desc: "Query in Hindi, Marathi, Tamil, Telugu and 18 more languages. Get answers in your own language.",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20"
  },
  {
    icon: Upload,
    title: "Document Intelligence",
    desc: "Upload court orders, judgments, petitions. AI extracts parties, sections, dates, outcomes automatically.",
    color: "text-gold-400",
    bg: "bg-gold-500/10 border-gold-500/20"
  },
  {
    icon: MessageSquare,
    title: "Conversational Q&A",
    desc: "Ask complex legal questions in plain language. Chat with your uploaded documents for instant answers.",
    color: "text-pink-400",
    bg: "bg-pink-500/10 border-pink-500/20"
  },
  {
    icon: TrendingUp,
    title: "Outcome Prediction",
    desc: "AI predicts likely case outcomes based on historical precedents and legal reasoning patterns.",
    color: "text-orange-400",
    bg: "bg-orange-500/10 border-orange-500/20"
  },
]

const STATS_CONFIG = [
  { key: 'total_searches', label: 'Searches', icon: Search },
  { key: 'documents_uploaded', label: 'Documents', icon: Upload },
  { key: 'chat_messages', label: 'AI Queries', icon: MessageSquare },
  { key: 'indexed_chunks', label: 'Legal Chunks', icon: BookOpen },
]

export default function Home() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [language, setLanguage] = useState('en')
  const [stats, setStats] = useState(null)
  const [aiStatus, setAiStatus] = useState(null)
  const [queryIdx, setQueryIdx] = useState(0)
  const [placeholder, setPlaceholder] = useState('')
  const [typing, setTyping] = useState(true)

  useEffect(() => {
    fetchStats()
    checkAiStatus()
  }, [])

  // Typing animation for placeholder
  useEffect(() => {
    const targetQuery = EXAMPLE_QUERIES[queryIdx]
    let i = 0
    setPlaceholder('')
    setTyping(true)

    const typeInterval = setInterval(() => {
      if (i < targetQuery.length) {
        setPlaceholder(prev => prev + targetQuery[i])
        i++
      } else {
        setTyping(false)
        clearInterval(typeInterval)
        setTimeout(() => {
          setQueryIdx(prev => (prev + 1) % EXAMPLE_QUERIES.length)
        }, 2500)
      }
    }, 45)

    return () => clearInterval(typeInterval)
  }, [queryIdx])

  const fetchStats = async () => {
    try {
      const data = await getStats()
      setStats(data)
    } catch { }
  }

  const checkAiStatus = async () => {
    try {
      const data = await checkHealth()
      setAiStatus(data.ai_available)
    } catch { }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query)}&lang=${language}`)
    }
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-gold-500/5 rounded-full blur-3xl" />
          <div className="absolute top-40 right-1/4 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#2d2b5214_1px,transparent_1px),linear-gradient(to_bottom,#2d2b5214_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-gold-500/10 border border-gold-500/20 text-gold-400 text-sm px-4 py-2 rounded-full mb-8 animate-fade-up">
            <Star className="w-3.5 h-3.5" />
            <span>AI-Powered Legal Intelligence for India</span>
            <Star className="w-3.5 h-3.5" />
          </div>

          {/* Title */}
          <h1 className="font-display text-6xl md:text-7xl font-bold leading-tight mb-6 animate-fade-up" style={{ animationDelay: '100ms' }}>
            <span className="text-legal-text">न्याय सेतु</span>
            <br />
            <span className="text-gradient-gold">Nyaya Setu</span>
          </h1>

          <p className="text-xl text-legal-muted max-w-2xl mx-auto mb-12 leading-relaxed animate-fade-up" style={{ animationDelay: '200ms' }}>
            Bridging justice for every Indian. AI that reads court orders, searches 1M+ cases,
            and answers your legal questions — in your language.
          </p>

          {/* AI Status */}
          {aiStatus !== null && (
            <div className={`inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full mb-6 ${
              aiStatus
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}>
              <div className={`w-1.5 h-1.5 rounded-full ${aiStatus ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              {aiStatus ? 'Gemini AI Connected' : 'Demo Mode — Configure API Key'}
            </div>
          )}

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="animate-fade-up" style={{ animationDelay: '300ms' }}>
            <div className="flex flex-col sm:flex-row gap-3 max-w-3xl mx-auto">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-legal-muted" />
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={placeholder + (typing ? '|' : '')}
                  className="input-field pl-12 h-14 text-base rounded-2xl shadow-xl shadow-black/20"
                />
              </div>
              <LanguageSelector value={language} onChange={setLanguage} />
              <button type="submit" className="btn-primary h-14 px-8 rounded-2xl whitespace-nowrap">
                Search Law
                <ArrowRight className="inline-block ml-2 w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Quick actions */}
          <div className="flex flex-wrap justify-center gap-3 mt-8 animate-fade-up" style={{ animationDelay: '400ms' }}>
            <button onClick={() => navigate('/upload')} className="btn-secondary flex items-center gap-2 rounded-xl">
              <Upload className="w-4 h-4" />
              Upload Document
            </button>
            <button onClick={() => navigate('/chat')} className="btn-secondary flex items-center gap-2 rounded-xl">
              <MessageSquare className="w-4 h-4" />
              Ask Legal AI
            </button>
          </div>
        </div>
      </section>

      {/* Stats */}
      {stats && (
        <section className="py-12 px-4 border-y border-legal-border">
          <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
            {STATS_CONFIG.map(({ key, label, icon: Icon }) => (
              <div key={key} className="text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Icon className="w-4 h-4 text-gold-400" />
                  <span className="font-display text-2xl font-bold text-legal-text">
                    {(stats[key] || 0).toLocaleString()}
                  </span>
                </div>
                <span className="text-sm text-legal-muted">{label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Features */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="font-display text-4xl font-bold text-legal-text mb-4">
              Everything You Need for Legal Research
            </h2>
            <p className="text-legal-muted text-lg max-w-2xl mx-auto">
              Nyaya Setu combines cutting-edge AI with the comprehensive Indian legal corpus
              to democratize access to justice.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feature, i) => (
              <div
                key={i}
                className="card-hover p-6 animate-fade-up"
                style={{ animationDelay: `${i * 80}ms`, animationFillMode: 'both' }}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border mb-4 ${feature.bg}`}>
                  <feature.icon className={`w-6 h-6 ${feature.color}`} />
                </div>
                <h3 className="font-semibold text-legal-text mb-2">{feature.title}</h3>
                <p className="text-sm text-legal-muted leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4">
        <div className="max-w-3xl mx-auto text-center card p-10 relative overflow-hidden">
          <div className="absolute inset-0 bg-gold-gradient opacity-5" />
          <Scale className="w-12 h-12 text-gold-400 mx-auto mb-4 animate-float" />
          <h2 className="font-display text-3xl font-bold text-legal-text mb-4">
            Start Your Legal Research
          </h2>
          <p className="text-legal-muted mb-8">
            Upload a court order, search for cases, or ask a legal question — all powered by Gemini AI
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={() => navigate('/search')} className="btn-primary flex items-center justify-center gap-2">
              <Search className="w-4 h-4" /> Search Cases
            </button>
            <button onClick={() => navigate('/upload')} className="btn-secondary flex items-center justify-center gap-2">
              <Upload className="w-4 h-4" /> Upload Document
            </button>
          </div>
          <p className="text-xs text-legal-muted mt-6">
            ⚖️ For research & educational purposes only. Not legal advice. Consult a qualified advocate.
          </p>
        </div>
      </section>
    </div>
  )
}
