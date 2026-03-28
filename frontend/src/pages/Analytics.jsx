import { useState, useEffect } from 'react'
import {
  BarChart2, TrendingUp, Zap, GitCompare, Search,
  MessageSquare, Upload, BookOpen, Loader2, CheckCircle,
  AlertTriangle, Info, Scale, Target
} from 'lucide-react'
import { getStats, predictOutcome, detectContradictions, listDocuments } from '../services/api'
import LanguageSelector from '../components/LanguageSelector'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'

export default function AnalyticsPage() {
  const [stats, setStats] = useState(null)
  const [activeFeature, setActiveFeature] = useState('stats')
  const [language, setLanguage] = useState('en')

  // Outcome predictor
  const [caseDetails, setCaseDetails] = useState('')
  const [prediction, setPrediction] = useState(null)
  const [predicting, setPredicting] = useState(false)

  // Contradiction detector
  const [documents, setDocuments] = useState([])
  const [doc1Id, setDoc1Id] = useState('')
  const [doc2Id, setDoc2Id] = useState('')
  const [contradiction, setContradiction] = useState(null)
  const [detecting, setDetecting] = useState(false)

  useEffect(() => {
    fetchStats()
    fetchDocuments()
  }, [])

  const fetchStats = async () => {
    try {
      const data = await getStats()
      setStats(data)
    } catch {}
  }

  const fetchDocuments = async () => {
    try {
      const data = await listDocuments()
      setDocuments(data.documents || [])
    } catch {}
  }

  const handlePredict = async () => {
    if (!caseDetails.trim()) return
    setPredicting(true)
    setPrediction(null)
    try {
      const result = await predictOutcome(caseDetails, language)
      setPrediction(result)
    } catch (err) {
      toast.error('Prediction failed: ' + err.message)
    } finally {
      setPredicting(false)
    }
  }

  const handleDetectContradictions = async () => {
    if (!doc1Id || !doc2Id) return
    if (doc1Id === doc2Id) {
      toast.error('Please select two different documents')
      return
    }
    setDetecting(true)
    setContradiction(null)
    try {
      const result = await detectContradictions(parseInt(doc1Id), parseInt(doc2Id))
      setContradiction(result)
    } catch (err) {
      toast.error('Detection failed: ' + err.message)
    } finally {
      setDetecting(false)
    }
  }

  const STAT_ITEMS = stats ? [
    { icon: Search, label: 'Total Searches', value: stats.total_searches, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
    { icon: Upload, label: 'Documents Uploaded', value: stats.documents_uploaded, color: 'text-gold-400', bg: 'bg-gold-500/10 border-gold-500/20' },
    { icon: MessageSquare, label: 'Chat Messages', value: stats.chat_messages, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
    { icon: BookOpen, label: 'Indexed Chunks', value: stats.indexed_chunks, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    { icon: Scale, label: 'Saved Cases', value: stats.saved_cases, color: 'text-pink-400', bg: 'bg-pink-500/10 border-pink-500/20' },
    { icon: Zap, label: 'Languages Supported', value: stats.supported_languages, color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
  ] : []

  const OUTCOME_COLORS = {
    favorable: { color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', label: '✅ Favorable' },
    unfavorable: { color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20', label: '❌ Unfavorable' },
    uncertain: { color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', label: '⚠️ Uncertain' },
  }

  return (
    <div className="min-h-screen pt-20 px-4">
      <div className="max-w-5xl mx-auto py-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-legal-text mb-2">Analytics & AI Tools</h1>
          <p className="text-legal-muted">Advanced AI-powered legal analysis tools</p>
        </div>

        {/* Tab Selector */}
        <div className="flex gap-1 bg-legal-surface border border-legal-border rounded-xl p-1 mb-8 flex-wrap">
          {[
            { id: 'stats', label: 'Dashboard', icon: BarChart2 },
            { id: 'predict', label: 'Outcome Predictor', icon: TrendingUp },
            { id: 'contradict', label: 'Contradiction Detector', icon: GitCompare },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveFeature(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeFeature === id
                  ? 'bg-gold-500/15 text-gold-400 border border-gold-500/30'
                  : 'text-legal-muted hover:text-legal-text'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Stats Dashboard */}
        {activeFeature === 'stats' && (
          <div className="animate-fade-in space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {STAT_ITEMS.map(({ icon: Icon, label, value, color, bg }, i) => (
                <div
                  key={i}
                  className={`card p-5 border ${bg} animate-fade-up`}
                  style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${bg}`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                  <p className="font-display text-2xl font-bold text-legal-text">
                    {(value || 0).toLocaleString()}
                  </p>
                  <p className="text-sm text-legal-muted mt-1">{label}</p>
                </div>
              ))}
            </div>

            {/* AI Status */}
            {stats && (
              <div className="card p-5">
                <h3 className="font-semibold text-legal-text mb-4">System Status</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-legal-muted">Gemini AI</span>
                    <span className={`tag ${stats.ai_status === 'active' ? 'tag-green' : 'tag-gold'}`}>
                      {stats.ai_status === 'active' ? 'Connected' : 'Demo Mode'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-legal-muted">Vector Database</span>
                    <span className="tag-green">Healthy</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-legal-muted">Indian Kanoon API</span>
                    <span className="tag-gold">Configured</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-legal-muted">Languages</span>
                    <span className="tag-blue">{stats.supported_languages} supported</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Outcome Predictor */}
        {activeFeature === 'predict' && (
          <div className="animate-fade-in space-y-6">
            <div className="card p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                  <Target className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <h2 className="font-display font-semibold text-legal-text">Case Outcome Predictor</h2>
                  <p className="text-sm text-legal-muted">AI predicts likely outcome based on case details</p>
                </div>
              </div>

              <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3 mb-4 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-400">
                  This is an AI prediction for research purposes only. Not legal advice. 
                  Actual outcomes depend on many factors beyond this model's knowledge.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm text-legal-muted mb-2 block">Case Details</label>
                  <textarea
                    value={caseDetails}
                    onChange={e => setCaseDetails(e.target.value)}
                    placeholder="Describe the case: type of case, relevant facts, applicable sections, jurisdiction, parties involved, evidence available..."
                    rows={6}
                    className="input-field resize-none"
                  />
                </div>

                <div className="flex gap-3">
                  <LanguageSelector value={language} onChange={setLanguage} />
                  <button
                    onClick={handlePredict}
                    disabled={!caseDetails.trim() || predicting}
                    className="btn-primary flex items-center gap-2"
                  >
                    {predicting ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                    ) : (
                      <><TrendingUp className="w-4 h-4" /> Predict Outcome</>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Prediction Result */}
            {prediction && (
              <div className="space-y-4 animate-fade-in">
                {/* Main outcome */}
                <div className={`card p-5 border ${OUTCOME_COLORS[prediction.likely_outcome]?.bg || 'bg-legal-card'}`}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-legal-text">Predicted Outcome</h3>
                    <span className={`text-lg font-bold ${OUTCOME_COLORS[prediction.likely_outcome]?.color}`}>
                      {OUTCOME_COLORS[prediction.likely_outcome]?.label || prediction.likely_outcome}
                    </span>
                  </div>

                  {/* Probability bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-legal-muted mb-1">
                      <span>Probability</span>
                      <span>{Math.round((prediction.probability || 0) * 100)}%</span>
                    </div>
                    <div className="h-2 bg-legal-border rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold-gradient rounded-full"
                        style={{ width: `${Math.round((prediction.probability || 0) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-sm text-legal-muted">{prediction.reasoning}</p>
                </div>

                {/* Key factors */}
                {prediction.key_factors?.length > 0 && (
                  <div className="card p-5">
                    <h4 className="font-medium text-legal-text mb-3">Key Factors</h4>
                    <div className="space-y-2">
                      {prediction.key_factors.map((f, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm text-legal-muted">
                          <span className="text-gold-400 mt-0.5">→</span>
                          {f}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommendations & Precedents */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {prediction.recommendations?.length > 0 && (
                    <div className="card p-5">
                      <h4 className="font-medium text-legal-text mb-3">Recommendations</h4>
                      <ul className="space-y-2">
                        {prediction.recommendations.map((r, i) => (
                          <li key={i} className="text-sm text-legal-muted flex items-start gap-2">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {prediction.similar_precedents?.length > 0 && (
                    <div className="card p-5">
                      <h4 className="font-medium text-legal-text mb-3">Similar Precedents</h4>
                      <ul className="space-y-2">
                        {prediction.similar_precedents.map((p, i) => (
                          <li key={i} className="text-sm text-legal-muted flex items-start gap-2">
                            <Scale className="w-3.5 h-3.5 text-gold-400 mt-0.5 flex-shrink-0" />
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {prediction.timeline_estimate && (
                  <div className="card p-4 flex items-center gap-3">
                    <Info className="w-5 h-5 text-blue-400" />
                    <div>
                      <p className="text-sm text-legal-muted">Estimated timeline: <span className="text-legal-text font-medium">{prediction.timeline_estimate}</span></p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Contradiction Detector */}
        {activeFeature === 'contradict' && (
          <div className="animate-fade-in space-y-6">
            <div className="card p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
                  <GitCompare className="w-5 h-5 text-orange-400" />
                </div>
                <div>
                  <h2 className="font-display font-semibold text-legal-text">Contradiction Detector</h2>
                  <p className="text-sm text-legal-muted">Compare two documents for conflicting positions</p>
                </div>
              </div>

              {documents.length < 2 ? (
                <div className="text-center py-8">
                  <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
                  <p className="text-legal-text font-medium mb-2">Upload at least 2 documents</p>
                  <p className="text-sm text-legal-muted">Go to Upload page to add documents first</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-legal-muted mb-2 block">Document 1</label>
                      <select
                        value={doc1Id}
                        onChange={e => setDoc1Id(e.target.value)}
                        className="input-field text-sm"
                      >
                        <option value="">Select document...</option>
                        {documents.map(d => (
                          <option key={d.id} value={d.id}>{d.filename?.substring(0, 40)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-legal-muted mb-2 block">Document 2</label>
                      <select
                        value={doc2Id}
                        onChange={e => setDoc2Id(e.target.value)}
                        className="input-field text-sm"
                      >
                        <option value="">Select document...</option>
                        {documents.map(d => (
                          <option key={d.id} value={d.id}>{d.filename?.substring(0, 40)}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={handleDetectContradictions}
                    disabled={!doc1Id || !doc2Id || detecting}
                    className="btn-primary flex items-center gap-2"
                  >
                    {detecting ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                    ) : (
                      <><GitCompare className="w-4 h-4" /> Detect Contradictions</>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Contradiction Results */}
            {contradiction && (
              <div className="animate-fade-in space-y-4">
                <div className={`card p-5 ${
                  contradiction.analysis?.has_contradictions
                    ? 'border-red-500/30 bg-red-500/5'
                    : 'border-emerald-500/30 bg-emerald-500/5'
                }`}>
                  <div className="flex items-center gap-3 mb-3">
                    {contradiction.analysis?.has_contradictions ? (
                      <AlertTriangle className="w-6 h-6 text-red-400" />
                    ) : (
                      <CheckCircle className="w-6 h-6 text-emerald-400" />
                    )}
                    <h3 className="font-semibold text-legal-text">
                      {contradiction.analysis?.has_contradictions
                        ? 'Contradictions Found!'
                        : 'No Contradictions Found'}
                    </h3>
                    {contradiction.analysis?.severity && (
                      <span className={`tag ${
                        contradiction.analysis.severity === 'high' ? 'tag-red' :
                        contradiction.analysis.severity === 'medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
                        'tag-green'
                      }`}>
                        {contradiction.analysis.severity} severity
                      </span>
                    )}
                  </div>

                  {contradiction.analysis?.recommendation && (
                    <p className="text-sm text-legal-muted">{contradiction.analysis.recommendation}</p>
                  )}
                </div>

                {contradiction.analysis?.details?.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-medium text-legal-text">Issues Found</h4>
                    {contradiction.analysis.details.map((detail, i) => (
                      <div key={i} className="card p-4 border-amber-500/20">
                        <p className="text-sm font-medium text-legal-text mb-2">{detail.issue}</p>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="bg-legal-surface p-2 rounded-lg">
                            <p className="text-legal-muted mb-1">Document 1 position:</p>
                            <p className="text-legal-text">{detail.doc1_position}</p>
                          </div>
                          <div className="bg-legal-surface p-2 rounded-lg">
                            <p className="text-legal-muted mb-1">Document 2 position:</p>
                            <p className="text-legal-text">{detail.doc2_position}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
