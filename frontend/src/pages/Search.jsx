import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search, Filter, SlidersHorizontal, X, ChevronDown,
  Database, Globe2, Clock, ArrowRight, RefreshCw
} from 'lucide-react'
import { searchLegal, getSearchHistory } from '../services/api'
import CaseCard from '../components/CaseCard'
import { CardSkeleton } from '../components/Skeletons'
import LanguageSelector from '../components/LanguageSelector'
import toast from 'react-hot-toast'

const COURTS = [
  'Supreme Court of India',
  'High Court of Bombay',
  'High Court of Delhi',
  'High Court of Madras',
  'High Court of Calcutta',
  'High Court of Allahabad',
  'High Court of Karnataka',
]

const DOC_TYPES = ['judgment', 'order', 'petition', 'notice', 'act', 'rule']

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [language, setLanguage] = useState(searchParams.get('lang') || 'en')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [history, setHistory] = useState([])
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(0)
  const [filters, setFilters] = useState({
    court: '',
    doc_type: '',
    from_date: '',
    to_date: '',
  })

  useEffect(() => {
    if (query) handleSearch()
    loadHistory()
  }, [])

  const loadHistory = async () => {
    try {
      const data = await getSearchHistory(10)
      setHistory(data.history || [])
    } catch { }
  }

  const handleSearch = async (e) => {
    e?.preventDefault()
    if (!query.trim()) return

    setLoading(true)
    setSearchParams({ q: query, lang: language })
    
    try {
      const activeFilters = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v)
      )
      const data = await searchLegal(query, language, Object.keys(activeFilters).length ? activeFilters : null, page)
      setResults(data)
      loadHistory()
    } catch (err) {
      toast.error('Search failed: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const allResults = [
    ...(results?.rag_results || []).map(r => ({
      id: r.metadata?.case_number || r.metadata?.document_id,
      title: r.metadata?.case_number ? `${r.metadata.court_name} — ${r.metadata.case_number}` : 'Local Document',
      court: r.metadata?.court_name,
      date: r.metadata?.judgment_date,
      excerpt: r.text?.substring(0, 400),
      relevance_score: r.relevance_score,
      doc_type: r.doc_type || r.metadata?.doc_type || 'document',
      source: 'local',
    })),
    ...(results?.kanoon_results?.results || []),
  ].sort((a, b) => (b.relevance_score || 0) - (a.relevance_score || 0))

  return (
    <div className="min-h-screen pt-20 px-4">
      <div className="max-w-6xl mx-auto py-8">
        {/* Search Header */}
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-legal-text mb-6">Legal Case Search</h1>
          
          <form onSubmit={handleSearch} className="space-y-3">
            {/* Full-width Search Input */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-legal-muted pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search cases, laws, sections... e.g. 'bail Section 437 CrPC' or 'धारा 302 आईपीसी'"
                className="input-field pl-12 py-4 pr-10 text-base w-full"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-legal-muted hover:text-legal-text">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Controls Row */}
            <div className="flex gap-3 items-center">
              <LanguageSelector value={language} onChange={setLanguage} />
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={`btn-secondary flex items-center gap-2 px-4 py-2 ${showFilters ? 'border-gold-500/40' : ''}`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
              </button>
              <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2 px-8 py-2 ml-auto">
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Search
              </button>
            </div>


            {/* Filters Panel */}
            {showFilters && (
              <div className="mt-4 p-4 card rounded-xl grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in">
                <div>
                  <label className="text-xs text-legal-muted mb-1.5 block">Court</label>
                  <select
                    value={filters.court}
                    onChange={e => setFilters(p => ({ ...p, court: e.target.value }))}
                    className="input-field text-sm py-2"
                  >
                    <option value="">All Courts</option>
                    {COURTS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-legal-muted mb-1.5 block">Document Type</label>
                  <select
                    value={filters.doc_type}
                    onChange={e => setFilters(p => ({ ...p, doc_type: e.target.value }))}
                    className="input-field text-sm py-2 capitalize"
                  >
                    <option value="">All Types</option>
                    {DOC_TYPES.map(t => <option key={t} value={t} className="capitalize">{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-legal-muted mb-1.5 block">From Date</label>
                  <input
                    type="date"
                    value={filters.from_date}
                    onChange={e => setFilters(p => ({ ...p, from_date: e.target.value }))}
                    className="input-field text-sm py-2"
                  />
                </div>
                <div>
                  <label className="text-xs text-legal-muted mb-1.5 block">To Date</label>
                  <input
                    type="date"
                    value={filters.to_date}
                    onChange={e => setFilters(p => ({ ...p, to_date: e.target.value }))}
                    className="input-field text-sm py-2"
                  />
                </div>
              </div>
            )}
          </form>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            {/* Recent Searches */}
            {history.length > 0 && (
              <div className="card p-4">
                <h3 className="text-sm font-medium text-legal-text flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-gold-400" />
                  Recent Searches
                </h3>
                <div className="space-y-1">
                  {history.slice(0, 6).map((item, i) => (
                    <button
                      key={i}
                      onClick={() => { setQuery(item.query); setTimeout(handleSearch, 100) }}
                      className="w-full text-left text-xs text-legal-muted hover:text-legal-text px-2 py-1.5 rounded-lg hover:bg-legal-surface transition-colors truncate"
                    >
                      {item.query}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Data Sources */}
            <div className="card p-4">
              <h3 className="text-sm font-medium text-legal-text flex items-center gap-2 mb-3">
                <Database className="w-4 h-4 text-gold-400" />
                Data Sources
              </h3>
              <div className="space-y-2 text-xs text-legal-muted">
                <div className="flex items-center justify-between">
                  <span>Indian Kanoon</span>
                  <span className="tag-green">Live</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Local Vector DB</span>
                  <span className="tag-green">Active</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Gemini AI</span>
                  <span className="tag-gold">Reranking</span>
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-3">
            {/* Stats bar */}
            {results && !loading && (
              <div className="flex items-center justify-between mb-4 text-sm">
                <span className="text-legal-muted">
                  Found <span className="text-gold-400 font-medium">{allResults.length}</span> results
                  {results.translated_query && (
                    <span className="ml-2 text-xs">
                      (Translated: "<span className="text-legal-text">{results.translated_query}</span>")
                    </span>
                  )}
                  {results.kanoon_results?.is_mock && (
                    <span className="ml-2 tag-gold">Demo Data</span>
                  )}
                </span>
              </div>
            )}

            {/* Loading */}
            {loading && (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => <CardSkeleton key={i} />)}
              </div>
            )}

            {/* No query yet */}
            {!loading && !results && (
              <div className="text-center py-20">
                <Globe2 className="w-16 h-16 text-legal-border mx-auto mb-4" />
                <p className="text-legal-muted mb-2">Search Indian case law</p>
                <p className="text-sm text-legal-muted/60">
                  Try: "property rights husband wife" or "bail Section 437 CrPC"
                </p>
              </div>
            )}

            {/* Results */}
            {!loading && allResults.length > 0 && (
              <div className="space-y-4">
                {allResults.map((result, i) => (
                  <CaseCard key={result.id || i} case={result} index={i} />
                ))}
              </div>
            )}

            {/* No results */}
            {!loading && results && allResults.length === 0 && (
              <div className="text-center py-20 card p-8">
                <Search className="w-12 h-12 text-legal-border mx-auto mb-4" />
                <p className="text-legal-text font-medium mb-2">No results found</p>
                <p className="text-sm text-legal-muted">Try different keywords or broaden your search</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
