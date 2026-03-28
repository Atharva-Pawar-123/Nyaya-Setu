import { Scale, Calendar, BookmarkPlus } from 'lucide-react';

export default function CaseCard({ case: caseProp, data, onSave, index }) {
  const item = caseProp || data;
  if (!item) return null;
  
  return (
    <div className="card p-5 hover:border-gold-500/50 transition-all group animate-fade-in" style={{ animationDelay: `${(index || 0) * 50}ms` }}>
      <div className="flex justify-between items-start mb-3">
        <div className="flex flex-col pr-4">
          {item.url ? (
            <a 
              href={item.url} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-lg font-semibold text-legal-text group-hover:text-gold-400 transition-colors"
              dangerouslySetInnerHTML={{ __html: item.title || item.case_number || "Unknown Case" }}
            />
          ) : (
            <h3 
              className="text-lg font-semibold text-legal-text group-hover:text-gold-400 transition-colors"
              dangerouslySetInnerHTML={{ __html: item.title || item.case_number || "Unknown Case" }}
            />
          )}
          <span className="text-[10px] text-legal-muted/50 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">ID: {item.id || item.case_id}</span>
        </div>
        {onSave && (
          <button 
            onClick={() => onSave(item)}
            className="text-legal-muted hover:text-gold-400 p-1 flex-shrink-0"
            title="Save Case"
          >
            <BookmarkPlus size={18} />
          </button>
        )}
      </div>
      
      <div className="flex flex-wrap gap-3 text-[11px] font-medium text-legal-muted mb-4 uppercase tracking-wider">
        {item.court_name || item.court ? (
          <div className="flex items-center space-x-1.5 bg-legal-surface border border-legal-border px-2 py-1 rounded">
            <Scale size={13} className="text-gold-400" />
            <span>{item.court_name || item.court}</span>
          </div>
        ) : null}
        
        {item.judgment_date || item.date ? (
          <div className="flex items-center space-x-1.5 bg-legal-surface border border-legal-border px-2 py-1 rounded">
            <Calendar size={13} className="text-gold-400" />
            <span>{item.judgment_date || item.date}</span>
          </div>
        ) : null}

        {item.outcome && (
          <span className="tag-green flex items-center">{item.outcome}</span>
        )}
        
        {item.doc_type && (
          <span className="tag-gold flex items-center capitalize">{item.doc_type}</span>
        )}

        {item.relevance_score ? (
          <span className="text-legal-muted/70 flex items-center">
            Match: {(item.relevance_score * 100).toFixed(0)}%
          </span>
        ) : null}
      </div>
      
      <p 
        className="text-sm text-legal-text/90 line-clamp-3 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: item.summary || item.text || item.excerpt || "No summary available." }}
      />
    </div>
  );
}
