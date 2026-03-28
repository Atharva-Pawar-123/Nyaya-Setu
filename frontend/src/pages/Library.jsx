import { useState, useEffect } from 'react'
import {
  BookOpen, Bookmark, FileText, Trash2, ExternalLink,
  Calendar, Building, Tag, MessageSquare, Search, RefreshCw
} from 'lucide-react'
import { getSavedCases, deleteSavedCase, listDocuments, deleteDocument } from '../services/api'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { DocumentSkeleton } from '../components/Skeletons'

export default function LibraryPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('saved')
  const [savedCases, setSavedCases] = useState([])
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQ, setSearchQ] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [casesData, docsData] = await Promise.all([
        getSavedCases(),
        listDocuments(),
      ])
      setSavedCases(casesData.cases || [])
      setDocuments(docsData.documents || [])
    } catch (err) {
      toast.error('Failed to load library')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteCase = async (id) => {
    try {
      await deleteSavedCase(id)
      setSavedCases(prev => prev.filter(c => c.id !== id))
      toast.success('Case removed')
    } catch {
      toast.error('Failed to remove case')
    }
  }

  const handleDeleteDoc = async (id) => {
    try {
      await deleteDocument(id)
      setDocuments(prev => prev.filter(d => d.id !== id))
      toast.success('Document deleted')
    } catch {
      toast.error('Failed to delete document')
    }
  }

  const filteredCases = savedCases.filter(c =>
    !searchQ || c.title.toLowerCase().includes(searchQ.toLowerCase()) ||
    c.court?.toLowerCase().includes(searchQ.toLowerCase())
  )

  const filteredDocs = documents.filter(d =>
    !searchQ || d.filename?.toLowerCase().includes(searchQ.toLowerCase()) ||
    d.court_name?.toLowerCase().includes(searchQ.toLowerCase())
  )

  const OUTCOME_COLORS = {
    allowed: 'tag-green',
    dismissed: 'tag-red',
    pending: 'tag-gold',
    settled: 'tag-blue',
    modified: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  }

  return (
    <div className="min-h-screen pt-20 px-4">
      <div className="max-w-5xl mx-auto py-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-legal-text mb-2">My Library</h1>
          <p className="text-legal-muted">Your saved cases and uploaded documents</p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          {/* Tabs */}
          <div className="flex gap-1 bg-legal-surface border border-legal-border rounded-xl p-1">
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'saved'
                  ? 'bg-gold-500/15 text-gold-400 border border-gold-500/30'
                  : 'text-legal-muted hover:text-legal-text'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              Saved Cases ({savedCases.length})
            </button>
            <button
              onClick={() => setActiveTab('docs')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'docs'
                  ? 'bg-gold-500/15 text-gold-400 border border-gold-500/30'
                  : 'text-legal-muted hover:text-legal-text'
              }`}
            >
              <FileText className="w-4 h-4" />
              Documents ({documents.length})
            </button>
          </div>

          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-legal-muted" />
            <input
              type="text"
              placeholder="Search library..."
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
              className="input-field pl-10 py-2.5 text-sm"
            />
          </div>

          <button onClick={loadData} className="btn-ghost flex items-center gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => <DocumentSkeleton key={i} />)}
          </div>
        )}

        {/* Saved Cases */}
        {!loading && activeTab === 'saved' && (
          <div className="space-y-4">
            {filteredCases.length === 0 ? (
              <div className="card p-12 text-center">
                <Bookmark className="w-12 h-12 text-legal-border mx-auto mb-4" />
                <p className="text-legal-text font-medium mb-2">No saved cases yet</p>
                <p className="text-sm text-legal-muted mb-4">Search for cases and bookmark them</p>
                <button onClick={() => navigate('/search')} className="btn-primary">
                  Search Cases
                </button>
              </div>
            ) : (
              filteredCases.map((caseItem) => (
                <div key={caseItem.id} className="card-hover p-5 animate-fade-up">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display font-semibold text-legal-text mb-2 leading-snug">
                        {caseItem.title}
                      </h3>

                      <div className="flex flex-wrap gap-3 text-xs text-legal-muted mb-3">
                        {caseItem.court && (
                          <span className="flex items-center gap-1">
                            <Building className="w-3.5 h-3.5" /> {caseItem.court}
                          </span>
                        )}
                        {caseItem.date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" /> {caseItem.date}
                          </span>
                        )}
                        {caseItem.tags?.map((tag, i) => (
                          <span key={i} className="flex items-center gap-1">
                            <Tag className="w-3.5 h-3.5" /> {tag}
                          </span>
                        ))}
                      </div>

                      {caseItem.summary && (
                        <p className="text-sm text-legal-muted line-clamp-2">{caseItem.summary}</p>
                      )}

                      {caseItem.notes && (
                        <div className="mt-2 p-2 bg-gold-500/5 border border-gold-500/10 rounded-lg">
                          <p className="text-xs text-gold-400">📝 {caseItem.notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 flex-shrink-0">
                      {caseItem.url && (
                        <a
                          href={caseItem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-ghost p-2 rounded-lg"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        onClick={() => handleDeleteCase(caseItem.id)}
                        className="p-2 rounded-lg text-legal-muted hover:text-red-400 hover:bg-red-500/10 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Documents */}
        {!loading && activeTab === 'docs' && (
          <div className="space-y-4">
            {filteredDocs.length === 0 ? (
              <div className="card p-12 text-center">
                <FileText className="w-12 h-12 text-legal-border mx-auto mb-4" />
                <p className="text-legal-text font-medium mb-2">No documents uploaded yet</p>
                <p className="text-sm text-legal-muted mb-4">Upload court orders and judgments for AI analysis</p>
                <button onClick={() => navigate('/upload')} className="btn-primary">
                  Upload Document
                </button>
              </div>
            ) : (
              filteredDocs.map((doc) => (
                <div key={doc.id} className="card-hover p-5 animate-fade-up">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4 text-gold-400 flex-shrink-0" />
                        <h3 className="font-medium text-legal-text truncate">{doc.filename}</h3>
                        {doc.is_indexed ? (
                          <span className="tag-green flex-shrink-0">Indexed</span>
                        ) : (
                          <span className="tag-gold flex-shrink-0">Processing</span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-3 text-xs text-legal-muted">
                        {doc.doc_type && <span className="capitalize">{doc.doc_type}</span>}
                        {doc.court_name && (
                          <span className="flex items-center gap-1">
                            <Building className="w-3 h-3" /> {doc.court_name}
                          </span>
                        )}
                        {doc.case_number && <span>#{doc.case_number}</span>}
                        {doc.judgment_date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {doc.judgment_date}
                          </span>
                        )}
                        {doc.outcome && (
                          <span className={`tag ${OUTCOME_COLORS[doc.outcome] || 'tag-blue'}`}>
                            {doc.outcome}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 flex-shrink-0">
                      <button
                        onClick={() => navigate(`/chat?docId=${doc.id}`)}
                        className="btn-ghost p-2 rounded-lg text-legal-muted hover:text-gold-400"
                        title="Chat about this document"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="p-2 rounded-lg text-legal-muted hover:text-red-400 hover:bg-red-500/10 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
