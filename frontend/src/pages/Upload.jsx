import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import {
  Upload, FileText, CheckCircle, XCircle, Loader2,
  Building, Calendar, Hash, User, Tag, Clock,
  ChevronDown, Download, MessageSquare, Zap, AlertCircle, Eye
} from 'lucide-react'
import {
  uploadDocument, getDocument, summarizeDocument, getDeadlines
} from '../services/api'
import LanguageSelector from '../components/LanguageSelector'
import { SummarySkeleton } from '../components/Skeletons'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

const SUMMARY_FORMATS = [
  { value: 'abstract', label: 'Abstract', desc: 'Quick academic summary' },
  { value: 'client_brief', label: 'Client Brief', desc: 'Plain language for clients' },
  { value: 'appeal', label: 'Appeal', desc: 'For appeal filing' },
  { value: 'review', label: 'Review', desc: 'For review petition' },
  { value: 'full', label: 'Full Analysis', desc: 'Comprehensive breakdown' },
]

export default function UploadPage() {
  const navigate = useNavigate()
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [document, setDocument] = useState(null)
  const [docId, setDocId] = useState(null)
  const [language, setLanguage] = useState('en')
  const [summaryFormat, setSummaryFormat] = useState('full')
  const [summary, setSummary] = useState('')
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [deadlines, setDeadlines] = useState([])
  const [activeTab, setActiveTab] = useState('entities')

  const onDrop = useCallback((acceptedFiles) => {
    const f = acceptedFiles[0]
    if (f) setFile(f)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024,
  })

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setUploadProgress(0)

    try {
      const result = await uploadDocument(file, language, (e) => {
        if (e.total) setUploadProgress(Math.round((e.loaded / e.total) * 100))
      })

      setDocId(result.document_id)
      toast.success('Document uploaded! Processing...')

      // Poll for completion
      let attempts = 0
      const poll = setInterval(async () => {
        attempts++
        try {
          const doc = await getDocument(result.document_id)
          setDocument(doc)
          if (doc.is_indexed || attempts > 12) {
            clearInterval(poll)
            if (doc.is_indexed) {
              toast.success('Document fully processed!')
              // Load deadlines
              try {
                const dl = await getDeadlines(result.document_id)
                setDeadlines(dl.deadlines || [])
              } catch {}
            }
          }
        } catch {}
      }, 3000)

    } catch (err) {
      toast.error('Upload failed: ' + err.message)
    } finally {
      setUploading(false)
    }
  }

  const handleSummarize = async () => {
    if (!docId) return
    setLoadingSummary(true)
    setSummary('')
    try {
      const result = await summarizeDocument(docId, summaryFormat, language)
      setSummary(result.summary)
      setActiveTab('summary')
    } catch (err) {
      toast.error('Summarization failed: ' + err.message)
    } finally {
      setLoadingSummary(false)
    }
  }

  const entities = document?.key_entities || {}

  return (
    <div className="min-h-screen pt-20 px-4">
      <div className="max-w-6xl mx-auto py-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-legal-text mb-2">Document Analysis</h1>
          <p className="text-legal-muted">Upload a court order, judgment, or petition for AI-powered analysis</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Upload Panel */}
          <div className="lg:col-span-2 space-y-4">
            {/* Dropzone */}
            <div
              {...getRootProps()}
              className={`card p-8 cursor-pointer text-center transition-all duration-300 ${
                isDragActive
                  ? 'border-gold-500/60 bg-gold-500/5 glow-gold'
                  : 'hover:border-gold-500/30 hover:bg-legal-surface'
              }`}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center">
                  {file ? (
                    <FileText className="w-8 h-8 text-gold-400" />
                  ) : (
                    <Upload className="w-8 h-8 text-gold-400 animate-float" />
                  )}
                </div>
                {file ? (
                  <div>
                    <p className="font-medium text-legal-text">{file.name}</p>
                    <p className="text-sm text-legal-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                ) : (
                  <div>
                    <p className="font-medium text-legal-text mb-1">
                      {isDragActive ? 'Drop your PDF here' : 'Drag & drop your PDF'}
                    </p>
                    <p className="text-sm text-legal-muted">Court orders, judgments, petitions — up to 50MB</p>
                  </div>
                )}
              </div>
            </div>

            {/* Settings */}
            <div className="card p-4 space-y-4">
              <div>
                <label className="text-sm text-legal-muted mb-2 block">Document Language</label>
                <LanguageSelector value={language} onChange={setLanguage} />
              </div>
            </div>

            {/* Upload button */}
            {file && !document && (
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="btn-primary w-full flex items-center justify-center gap-2 h-12"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading {uploadProgress}%
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    Analyze Document
                  </>
                )}
              </button>
            )}

            {/* Progress bar */}
            {uploading && (
              <div className="h-2 bg-legal-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-gold-gradient transition-all duration-300 rounded-full"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}

            {/* Processing indicator */}
            {document && !document.is_indexed && (
              <div className="card p-4 flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-gold-400 animate-spin flex-shrink-0" />
                <div>
                  <p className="text-sm text-legal-text font-medium">Processing document...</p>
                  <p className="text-xs text-legal-muted">Extracting entities and indexing</p>
                </div>
              </div>
            )}

            {/* Success */}
            {document?.is_indexed && (
              <div className="card p-4 border-emerald-500/20 bg-emerald-500/5 flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <div>
                  <p className="text-sm text-emerald-400 font-medium">Document ready!</p>
                  <p className="text-xs text-legal-muted">Analysis complete</p>
                </div>
              </div>
            )}

            {/* Actions after upload */}
            {document && (
              <div className="space-y-3">
                <button
                  onClick={() => navigate(`/chat?docId=${docId}`)}
                  className="btn-secondary w-full flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  Chat About This Document
                </button>
              </div>
            )}
          </div>

          {/* Analysis Results */}
          <div className="lg:col-span-3">
            {!document ? (
              <div className="card flex items-center justify-center h-64">
                <div className="text-center">
                  <Eye className="w-12 h-12 text-legal-border mx-auto mb-3" />
                  <p className="text-legal-muted">Upload a document to see AI analysis</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Tabs */}
                <div className="flex gap-1 bg-legal-surface border border-legal-border rounded-xl p-1">
                  {[
                    { id: 'entities', label: 'Key Info' },
                    { id: 'summary', label: 'Summary' },
                    { id: 'deadlines', label: `Deadlines ${deadlines.length > 0 ? `(${deadlines.length})` : ''}` },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                        activeTab === tab.id
                          ? 'bg-gold-500/15 text-gold-400 border border-gold-500/30'
                          : 'text-legal-muted hover:text-legal-text'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Entities Tab */}
                {activeTab === 'entities' && (
                  <div className="card p-5 space-y-4 animate-fade-in">
                    <h3 className="font-display text-lg font-semibold text-legal-text">Extracted Information</h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        { icon: Building, label: 'Court', value: document.court_name },
                        { icon: Hash, label: 'Case Number', value: document.case_number },
                        { icon: Calendar, label: 'Date', value: document.judgment_date },
                        { icon: User, label: 'Judge', value: document.judge_name },
                        { icon: Tag, label: 'Type', value: document.doc_type },
                        { icon: CheckCircle, label: 'Outcome', value: document.outcome },
                      ].map(({ icon: Icon, label, value }) => value ? (
                        <div key={label} className="bg-legal-surface rounded-xl p-3.5 border border-legal-border">
                          <div className="flex items-center gap-2 mb-1">
                            <Icon className="w-3.5 h-3.5 text-gold-400" />
                            <span className="text-xs text-legal-muted font-medium uppercase tracking-wide">{label}</span>
                          </div>
                          <p className="text-sm text-legal-text font-medium">{value}</p>
                        </div>
                      ) : null)}
                    </div>

                    {/* Parties */}
                    {(entities.petitioner || entities.respondent) && (
                      <div className="bg-legal-surface rounded-xl p-4 border border-legal-border">
                        <p className="text-xs text-legal-muted font-medium uppercase tracking-wide mb-2">Parties</p>
                        <div className="flex items-center gap-3 text-sm">
                          {entities.petitioner && (
                            <span className="text-legal-text font-medium">{entities.petitioner}</span>
                          )}
                          {entities.petitioner && entities.respondent && (
                            <span className="text-gold-400 font-bold">vs</span>
                          )}
                          {entities.respondent && (
                            <span className="text-legal-text font-medium">{entities.respondent}</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Sections Cited */}
                    {entities.legal_sections?.length > 0 && (
                      <div>
                        <p className="text-xs text-legal-muted font-medium uppercase tracking-wide mb-2">Sections Cited</p>
                        <div className="flex flex-wrap gap-2">
                          {entities.legal_sections.map((sec, i) => (
                            <span key={i} className="tag-blue">{sec}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Key Issues */}
                    {entities.key_issues?.length > 0 && (
                      <div>
                        <p className="text-xs text-legal-muted font-medium uppercase tracking-wide mb-2">Key Issues</p>
                        <ul className="space-y-1.5">
                          {entities.key_issues.map((issue, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-legal-muted">
                              <span className="text-gold-400 mt-0.5">•</span>
                              {issue}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Summary Tab */}
                {activeTab === 'summary' && (
                  <div className="space-y-4 animate-fade-in">
                    {/* Format selector */}
                    <div className="card p-4">
                      <p className="text-sm text-legal-muted mb-3">Summary Format</p>
                      <div className="flex flex-wrap gap-2">
                        {SUMMARY_FORMATS.map(fmt => (
                          <button
                            key={fmt.value}
                            onClick={() => setSummaryFormat(fmt.value)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                              summaryFormat === fmt.value
                                ? 'bg-gold-500/15 text-gold-400 border-gold-500/30'
                                : 'border-legal-border text-legal-muted hover:text-legal-text hover:border-legal-border'
                            }`}
                          >
                            {fmt.label}
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={handleSummarize}
                        disabled={loadingSummary}
                        className="btn-primary mt-3 flex items-center gap-2"
                      >
                        {loadingSummary ? (
                          <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
                        ) : (
                          <><Zap className="w-4 h-4" /> Generate Summary</>
                        )}
                      </button>
                    </div>

                    {loadingSummary && <SummarySkeleton />}

                    {summary && (
                      <div className="card p-6">
                        <div className="prose-legal">
                          <ReactMarkdown>{summary}</ReactMarkdown>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Deadlines Tab */}
                {activeTab === 'deadlines' && (
                  <div className="space-y-3 animate-fade-in">
                    {deadlines.length === 0 ? (
                      <div className="card p-8 text-center">
                        <Clock className="w-10 h-10 text-legal-border mx-auto mb-3" />
                        <p className="text-legal-muted text-sm">
                          {document.is_indexed ? 'No deadlines found in this document' : 'Processing document...'}
                        </p>
                      </div>
                    ) : (
                      deadlines.map((dl, i) => (
                        <div key={i} className={`card p-4 border-l-4 ${
                          dl.urgency === 'high' ? 'border-red-500' :
                          dl.urgency === 'medium' ? 'border-amber-500' : 'border-emerald-500'
                        }`}>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium text-legal-text">{dl.description}</p>
                              <p className="text-xs text-legal-muted mt-0.5">{dl.type?.replace(/_/g, ' ')}</p>
                              {dl.section && <p className="text-xs text-gold-400 mt-1">{dl.section}</p>}
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-sm font-medium text-legal-text">{dl.date}</p>
                              <span className={`tag text-xs ${
                                dl.urgency === 'high' ? 'tag-red' :
                                dl.urgency === 'medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'tag-green'
                              }`}>
                                {dl.urgency}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
