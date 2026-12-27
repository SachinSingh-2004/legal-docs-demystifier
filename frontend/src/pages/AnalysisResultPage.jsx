import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { FileText, ShieldAlert, AlertTriangle, Calendar, DollarSign, HelpCircle, Layers, MessageSquare, ArrowLeft, Languages, ClipboardList, CheckCircle, Info, Printer, Copy, Check, Sparkles, ChevronDown, ChevronUp, ArrowUpRight } from 'lucide-react';
import toast from '../utils/toast';
import MarkdownMessage from '../components/MarkdownMessage';

/**
 * Split dense plain-text paragraphs into readable 2-sentence blocks
 * while preserving decimals/extensions like 8.2, Node.js, B.Tech, Next.js.
 */
const splitIntoReadableParagraphs = (rawText) => {
  if (!rawText) return [];
  const text = String(rawText).trim();
  if (text.includes('\n\n') || /^(\s*[-*•#]|\d+\.)/m.test(text)) {
    return [text];
  }
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z])/).map(s => s.trim()).filter(Boolean);
  if (sentences.length <= 2) return [text];
  const chunks = [];
  for (let i = 0; i < sentences.length; i += 2) {
    chunks.push(sentences.slice(i, i + 2).join(' '));
  }
  return chunks;
};

/**
 * Parse "**Question?** Answer..." or "**Heading:** Body..." blocks into clean Q&A tiles.
 */
const parseStructuredBlocks = (rawText) => {
  if (!rawText) return { intro: '', items: [] };
  const normalized = String(rawText).replace(/\r\n/g, '\n').trim();
  const blocks = normalized.split(/\n{2,}/).map(b => b.trim()).filter(Boolean);

  let intro = '';
  const items = [];

  for (const block of blocks) {
    const qaMatch = block.match(/^\*{2}([^*]+?)\*{2}\s*([\s\S]+)$/);
    if (qaMatch) {
      items.push({
        heading: qaMatch[1].replace(/:\s*$/, '').trim(),
        body: qaMatch[2].trim()
      });
    } else if (items.length === 0 && !intro) {
      intro = block;
    } else {
      items.push({ heading: '', body: block });
    }
  }

  return { intro, items };
};

const AnalysisResultPage = () => {
  const { analysisId } = useParams();

  const [analysisRecord, setAnalysisRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary');
  const [translating, setTranslating] = useState(false);
  const [currentAnalysisJSON, setCurrentAnalysisJSON] = useState(null);
  const [currentLang, setCurrentLang] = useState('en');
  const [checkedItems, setCheckedItems] = useState({});
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [expandSummary, setExpandSummary] = useState(false);

  const toggleCheck = (idx) => {
    setCheckedItems(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopySummary = async () => {
    const summaryText = [
      `Document: ${analysisRecord?.documentId?.fileName || 'Report'}`,
      `Risk Level: ${(analysis?.riskLevel || 'low').toUpperCase()}`,
      '',
      'Executive Summary:',
      analysis?.executiveSummary || 'N/A',
      '',
      'Plain Language Breakdown:',
      analysis?.plainLanguageSummary || 'N/A'
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      toast.success('Summary copied to clipboard!');
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      toast.error('Could not copy summary');
    }
  };

  useEffect(() => {
    const fetchAnalysisData = async () => {
      try {
        setLoading(true);
        const res = await apiFetch(`/api/analyze/${analysisId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to fetch analysis details');
        
        setAnalysisRecord(data.analysis);
        setCurrentAnalysisJSON(data.analysis.analysis);
        setCurrentLang(data.analysis.language || 'en');
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalysisData();
  }, [analysisId]);

  const handleTranslate = async (langCode) => {
    if (langCode === currentLang) return;
    
    setTranslating(true);
    try {
      const res = await apiFetch(`/api/translation/${analysisId}`, {
        method: 'POST',
        body: JSON.stringify({ language: langCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Translation failed');

      setCurrentAnalysisJSON(data.translation);
      setCurrentLang(langCode);
      toast.success(`Translated to ${langCode === 'hi' ? 'Hindi' : 'English'}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTranslating(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-12 flex flex-col items-center justify-center min-h-[400px]">
        <div className="spinner mb-4"></div>
        <p className="font-semibold text-sm animate-pulse">Retrieving contract audit metrics...</p>
      </div>
    );
  }

  if (!analysisRecord) {
    return (
      <div className="container py-12 text-center">
        <ShieldAlert size={48} className="mx-auto text-red-500 mb-4" />
        <h3 className="font-bold text-lg">Report Not Found</h3>
        <p className="text-xs text-[var(--text-secondary)] mt-1">This analysis could not be found or you do not have permission to view it.</p>
        <Link to="/dashboard" className="btn btn-primary btn-sm mt-4">Back to Dashboard</Link>
      </div>
    );
  }

  const { documentId } = analysisRecord;
  const analysis = currentAnalysisJSON || {};
  const docTypeLower = (analysis.documentType || '').toLowerCase();
  const domain = (analysis.documentDomain || '').toLowerCase();
  const isResume = domain === 'career' || docTypeLower.includes('resume') || docTypeLower.includes('cv') || (analysis.atsScore !== null && analysis.atsScore !== undefined);
  const nonContractDomains = ['personal_biodata', 'personal_identity', 'medical', 'academic_tech', 'travel'];
  const isNonContract = !isResume && (
    nonContractDomains.includes(domain) ||
    /biodata|medical|lab\s+report|prescription|ticket|itinerary|certificate|marksheet|transcript|project\s+report|thesis|research\s+paper|invoice|receipt/.test(docTypeLower)
  );
  const hasExtractedFields = Array.isArray(analysis.extractedFields) && analysis.extractedFields.length > 0;
  const hasHighlights = Array.isArray(analysis.keyHighlights) && analysis.keyHighlights.length > 0;

  const domainLabels = {
    personal_biodata: 'Personal & Biodata',
    career: 'Career & Resume',
    personal_identity: 'ID & Certificate',
    employment: 'Employment & HR',
    property: 'Real Estate & Property',
    legal: 'Legal & Contract',
    finance: 'Finance & Tax',
    medical: 'Medical & Health',
    academic_tech: 'Academic & Tech',
    travel: 'Travel & Booking',
    other: 'General Document'
  };
  const domainLabel = domainLabels[domain] || (isResume ? 'Career & Resume' : 'Document Analysis');

  const getRiskBadge = (level) => {
    const l = (level || '').toLowerCase();
    if (l === 'high') return 'risk-high';
    if (l === 'medium') return 'risk-medium';
    return 'risk-low';
  };

  const getClauseBorder = (importance) => {
    const imp = (importance || '').toLowerCase();
    if (imp === 'high') return 'clause-legal';
    if (imp === 'medium') return 'clause-financial';
    return 'clause-operational';
  };

  return (
    <div className="container py-8 animate-fade-in">
      {/* Header breadcrumb */}
      <div className="no-print flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <Link to="/dashboard" className="flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--primary)] font-semibold transition">
          <ArrowLeft size={14} /> Back to Dashboard
        </Link>

        {/* Translation Trigger & Tools */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleTranslate('en')}
            className={`btn btn-sm ${currentLang === 'en' ? 'btn-primary' : 'btn-secondary'} flex items-center gap-1`}
            disabled={translating}
          >
            <Languages size={12} /> EN
          </button>
          <button
            onClick={() => handleTranslate('hi')}
            className={`btn btn-sm ${currentLang === 'hi' ? 'btn-primary' : 'btn-secondary'} flex items-center gap-1`}
            disabled={translating}
          >
            <Languages size={12} /> हिन्दी (HI)
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            className="btn btn-secondary btn-sm flex items-center gap-1.5"
          >
            {copiedSummary ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            {copiedSummary ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-secondary btn-sm flex items-center gap-1.5"
          >
            <Printer size={14} /> Save PDF
          </button>
          <Link to={`/chat/${documentId._id}`} className="btn btn-secondary btn-sm flex items-center gap-1.5 text-teal-600 hover:bg-teal-50">
            <MessageSquare size={14} /> AI Document Chat
          </Link>
          <Link to={`/whatif/${documentId._id}`} className="btn btn-secondary btn-sm flex items-center gap-1.5 text-purple-600 hover:bg-purple-50">
            <Layers size={14} /> What-If Scenario
          </Link>
        </div>
      </div>

      {/* Legal Disclaimer Notice */}
      <div className="no-print mb-5 px-4 py-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-[11.5px] text-amber-900 dark:text-amber-200 flex items-center gap-2">
        <Info size={14} className="shrink-0" />
        <span>
          <strong>AI Notice:</strong> This report is generated for informational clarity and does not constitute formal legal advice. Consult a qualified attorney before signing high-stakes agreements.
        </span>
      </div>

      {/* Metadata Card */}
      <div className="card p-6 mb-8 bg-brand-mesh text-white border-none shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`risk-badge ${getRiskBadge(analysis.riskLevel)}`}>
              {analysis.riskLevel} Risk
            </span>
            <span className="text-xs bg-white/15 border border-white/25 text-white font-semibold px-2.5 py-0.5 rounded-full capitalize">
              {analysisRecord.persona} view
            </span>
            <span className="text-xs bg-white/15 border border-white/25 text-white font-semibold px-2.5 py-0.5 rounded-full uppercase">
              {currentLang}
            </span>
          </div>
          <h2 className="font-display font-bold mt-2.5 text-white">{documentId.fileName}</h2>
          <p className="text-xs text-teal-100 mt-1 font-medium">
            {domainLabel} • {analysis.documentType || 'General Document'} • Confidence: {((analysis.confidenceScore || 0.9) * 100).toFixed(0)}%
          </p>
        </div>

        <div className="flex items-center gap-5 bg-white/15 backdrop-blur-sm border border-white/20 p-4 rounded-xl w-full md:w-auto">
          {isResume && analysis.atsScore !== null && (
            <>
              <div className="text-center flex-1 md:flex-none">
                <p className="text-[10px] text-teal-100 uppercase font-bold tracking-wider">ATS Score</p>
                <p className={`font-bold text-sm mt-0.5 ${analysis.atsScore >= 80 ? 'text-emerald-200' : analysis.atsScore >= 60 ? 'text-amber-200' : 'text-rose-200'}`}>{analysis.atsScore}%</p>
              </div>
              <div className="w-px h-8 bg-white/25"></div>
            </>
          )}
          <div className="text-center flex-1 md:flex-none">
            <p className="text-[10px] text-teal-100 uppercase font-bold tracking-wider">Analysis Status</p>
            <p className="font-bold text-sm text-emerald-200 mt-0.5">READY</p>
          </div>
          <div className="w-px h-8 bg-white/25"></div>
          <div className="text-center flex-1 md:flex-none">
            <p className="text-[10px] text-teal-100 uppercase font-bold tracking-wider">Confidence</p>
            <p className="font-bold text-sm text-amber-200 mt-0.5">{((analysis.confidenceScore || 0.9) * 100).toFixed(0)}%</p>
          </div>
        </div>
      </div>

      {/* Tab controls — adapts automatically to document domain */}
      <div className="tabs-nav mb-6">
        <button onClick={() => setActiveTab('summary')} className={`tab-btn ${activeTab === 'summary' ? 'active' : ''}`}>Overview Summary</button>
        {isResume ? (
          <>
            <button onClick={() => setActiveTab('skills')} className={`tab-btn ${activeTab === 'skills' ? 'active' : ''}`}>Extracted Skills</button>
            <button onClick={() => setActiveTab('ats')} className={`tab-btn ${activeTab === 'ats' ? 'active' : ''}`}>ATS Score & Feedback</button>
            <button onClick={() => setActiveTab('contact')} className={`tab-btn ${activeTab === 'contact' ? 'active' : ''}`}>Candidate Contacts</button>
          </>
        ) : isNonContract ? (
          <>
            <button onClick={() => setActiveTab('details')} className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`}>Extracted Details</button>
            <button onClick={() => setActiveTab('highlights')} className={`tab-btn ${activeTab === 'highlights' ? 'active' : ''}`}>Key Highlights</button>
            <button onClick={() => setActiveTab('checklist')} className={`tab-btn ${activeTab === 'checklist' ? 'active' : ''}`}>Action Checklist</button>
          </>
        ) : (
          <>
            {hasExtractedFields && (
              <button onClick={() => setActiveTab('details')} className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`}>Key Info</button>
            )}
            <button onClick={() => setActiveTab('clauses')} className={`tab-btn ${activeTab === 'clauses' ? 'active' : ''}`}>Key Clauses</button>
            <button onClick={() => setActiveTab('flags')} className={`tab-btn ${activeTab === 'flags' ? 'active' : ''}`}>Red Flags & Risks</button>
            <button onClick={() => setActiveTab('obligations')} className={`tab-btn ${activeTab === 'obligations' ? 'active' : ''}`}>Obligations & Dates</button>
            <button onClick={() => setActiveTab('compliance')} className={`tab-btn ${activeTab === 'compliance' ? 'active' : ''}`}>Missing Clauses</button>
            <button onClick={() => setActiveTab('checklist')} className={`tab-btn ${activeTab === 'checklist' ? 'active' : ''}`}>Action Checklist & Caveats</button>
          </>
        )}
      </div>

      {/* Adaptive Tab: Extracted Details (Biodata, Medical, Finance, Academic, ID, Travel, etc.) */}
      {activeTab === 'details' && (
        <div className="card p-6">
          <div className="flex items-center justify-between pb-3.5 mb-5 border-b border-[var(--border)]">
            <h3 className="font-display font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
              <FileText size={18} className="text-teal-600" />
              Extracted Document Details ({domainLabel})
            </h3>
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              {analysis.extractedFields?.length || 0} fields
            </span>
          </div>
          {hasExtractedFields ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {analysis.extractedFields.map((field, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-teal-400 transition"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300 mb-1">
                    {field.label || 'Detail'}
                  </p>
                  <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug break-words">
                    {field.value || 'Information Not Found In Document'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)] italic">
              No structured fields were returned for this report. Re-upload the document to extract detailed fields automatically.
            </p>
          )}
        </div>
      )}

      {/* Adaptive Tab: Key Highlights */}
      {activeTab === 'highlights' && (
        <div className="card p-6">
          <h3 className="font-display font-bold text-sm mb-5 text-[var(--text-primary)] flex items-center gap-2">
            <Sparkles size={18} className="text-amber-500" />
            Key Highlights & Insights
          </h3>
          {hasHighlights ? (
            <div className="space-y-3">
              {analysis.keyHighlights.map((hl, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] border-l-4 border-l-teal-500 flex items-start gap-3"
                >
                  <span className="shrink-0 w-6 h-6 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200 text-[11px] font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div className="text-sm text-[var(--text-primary)] leading-relaxed flex-1">
                    <MarkdownMessage content={hl} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)] italic">No highlights extracted for this document.</p>
          )}
        </div>
      )}

      {/* Tab Content 1: Overview Summary */}
      {activeTab === 'summary' && (() => {
        const execText = analysis.executiveSummary || 'No summary available.';
        const execParagraphs = splitIntoReadableParagraphs(execText);
        const execLead = execParagraphs[0] || '';
        const execRest = execParagraphs.slice(1);
        const hasLongExec = execRest.length > 2;
        const visibleExecRest = !hasLongExec || expandSummary ? execRest : execRest.slice(0, 2);

        const plainParsed = parseStructuredBlocks(analysis.plainLanguageSummary || '');
        const hasStructuredPlain = plainParsed.items.some(it => !!it.heading);

        const recCount = analysis.recommendations?.length || 0;
        const skillCount = analysis.extractedSkills?.length || 0;
        const clauseCount = analysis.importantClauses?.length || 0;
        const flagCount = analysis.redFlags?.length || 0;

        return (
          <div className="space-y-6">
            {/* Quick Snapshot Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4 border border-[var(--border)]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">Document Type</p>
                <p className="font-display font-bold text-sm text-[var(--text-primary)] truncate" title={analysis.documentType || 'General Document'}>
                  {analysis.documentType || 'General Document'}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 capitalize">{analysisRecord.persona} view • {currentLang.toUpperCase()}</p>
              </div>

              {isResume ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('ats')}
                  className="card p-4 border border-[var(--border)] text-left hover:border-teal-400 transition cursor-pointer bg-[var(--surface)]"
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">ATS Score</p>
                    <ArrowUpRight size={13} className="text-teal-600" />
                  </div>
                  <p className={`font-display font-extrabold text-xl ${
                    (analysis.atsScore || 0) >= 80 ? 'text-emerald-600' : (analysis.atsScore || 0) >= 60 ? 'text-amber-600' : 'text-rose-600'
                  }`}>
                    {analysis.atsScore !== null && analysis.atsScore !== undefined ? `${analysis.atsScore}%` : '—'}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">View ATS feedback</p>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('flags')}
                  className="card p-4 border border-[var(--border)] text-left hover:border-teal-400 transition cursor-pointer bg-[var(--surface)]"
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Red Flags</p>
                    <ArrowUpRight size={13} className="text-rose-500" />
                  </div>
                  <p className="font-display font-extrabold text-xl text-[var(--text-primary)]">{flagCount}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 capitalize">{analysis.riskLevel || 'low'} overall risk</p>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab(isResume ? 'skills' : 'clauses')}
                className="card p-4 border border-[var(--border)] text-left hover:border-teal-400 transition cursor-pointer bg-[var(--surface)]"
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {isResume ? 'Extracted Skills' : 'Key Clauses'}
                  </p>
                  <ArrowUpRight size={13} className="text-teal-600" />
                </div>
                <p className="font-display font-extrabold text-xl text-[var(--text-primary)]">
                  {isResume ? skillCount : clauseCount}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {isResume ? 'Tap to view skills' : 'Tap to inspect clauses'}
                </p>
              </button>

              <div className="card p-4 border border-[var(--border)]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">Action Items</p>
                <p className="font-display font-extrabold text-xl text-[var(--text-primary)]">{recCount}</p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">Recommended steps</p>
              </div>
            </div>

            {/* Executive Summary + Plain Language Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Executive Summary Card */}
              <div className="card p-6 border border-[var(--border)]">
                <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[var(--border)]">
                  <h3 className="font-display font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 flex items-center justify-center">
                      <ClipboardList size={16} />
                    </span>
                    Executive Summary
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-900/30 dark:text-teal-200 dark:border-teal-800/60">
                    Key Brief
                  </span>
                </div>

                {/* Highlighted Lead Takeaway */}
                {execLead && (
                  <div className="p-4 mb-4 rounded-xl bg-teal-50/80 dark:bg-teal-950/35 border-l-4 border-teal-600">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300 mb-1 flex items-center gap-1">
                      <Sparkles size={11} /> Snapshot Takeaway
                    </p>
                    <MarkdownMessage content={execLead} />
                  </div>
                )}

                {/* Readable Chunked Paragraphs */}
                {visibleExecRest.length > 0 && (
                  <div className="space-y-3">
                    {visibleExecRest.map((para, idx) => (
                      <div key={idx} className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                        <MarkdownMessage content={para} />
                      </div>
                    ))}
                  </div>
                )}

                {hasLongExec && (
                  <button
                    type="button"
                    onClick={() => setExpandSummary(prev => !prev)}
                    className="no-print mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline bg-transparent cursor-pointer"
                  >
                    {expandSummary ? (
                      <>Show less <ChevronUp size={14} /></>
                    ) : (
                      <>Read full summary ({execRest.length - 2} more sections) <ChevronDown size={14} /></>
                    )}
                  </button>
                )}
              </div>

              {/* Plain Language Breakdown Card */}
              <div className="card p-6 border border-[var(--border)]">
                <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[var(--border)]">
                  <h3 className="font-display font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 flex items-center justify-center">
                      <Info size={16} />
                    </span>
                    Plain Language Breakdown
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:border-amber-800/60">
                    Easy Read
                  </span>
                </div>

                {!analysis.plainLanguageSummary ? (
                  <p className="text-xs text-[var(--text-muted)] italic">No breakdown details generated.</p>
                ) : hasStructuredPlain ? (
                  <div className="space-y-3">
                    {plainParsed.intro && (
                      <div className="p-3.5 rounded-xl bg-[var(--surface-2)] text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
                        <MarkdownMessage content={plainParsed.intro} />
                      </div>
                    )}
                    {plainParsed.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] border-l-4 border-l-teal-500"
                      >
                        {item.heading && (
                          <h4 className="font-display font-bold text-xs sm:text-[13px] text-teal-900 dark:text-teal-300 mb-1.5">
                            {item.heading}
                          </h4>
                        )}
                        <MarkdownMessage content={item.body} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {splitIntoReadableParagraphs(analysis.plainLanguageSummary).map((para, idx) => (
                      <MarkdownMessage key={idx} content={para} />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recommendations Card */}
            <div className="card p-6 border border-[var(--border)]">
              <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[var(--border)]">
                <h3 className="font-display font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 flex items-center justify-center">
                    <CheckCircle size={16} />
                  </span>
                  Recommendations & Action Items
                </h3>
                {recCount > 0 && (
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">
                    {recCount} priority {recCount === 1 ? 'step' : 'steps'}
                  </span>
                )}
              </div>

              {analysis.recommendations && analysis.recommendations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analysis.recommendations.map((rec, i) => (
                    <div
                      key={i}
                      className="p-4 bg-[var(--surface-2)] rounded-xl border border-[var(--border)] hover:border-teal-400 transition flex items-start gap-3.5"
                    >
                      <span className="shrink-0 w-7 h-7 rounded-lg bg-brand-mesh text-white text-[11px] font-bold flex items-center justify-center shadow-sm">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-[13px] text-[var(--text-primary)] mb-1 leading-snug">
                          {rec.action}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {rec.rationale}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] italic">No recommendations identified.</p>
              )}
            </div>
          </div>
        );
      })()}

      {/* Tab Content 2: Key Clauses */}
      {activeTab === 'clauses' && (
        <div className="card p-6">
          <h3 className="font-display font-semibold text-sm mb-6 text-[var(--text-primary)]">Contractual Key Clauses</h3>
          {analysis.importantClauses && analysis.importantClauses.length > 0 ? (
            <div className="space-y-4">
              {analysis.importantClauses.map((cls, i) => (
                <div key={i} className={`clause-card ${getClauseBorder(cls.importance)}`}>
                  <div className="flex justify-between items-start gap-4">
                    <h4 className="font-bold text-sm text-[var(--text-primary)]">{cls.title || 'Clause'}</h4>
                    <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                      (cls.importance || '').toLowerCase() === 'high'
                        ? 'bg-red-100 text-red-800 border border-red-200 dark:bg-red-900/40 dark:text-red-200 dark:border-red-800/60'
                        : (cls.importance || '').toLowerCase() === 'medium'
                        ? 'bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-800/60'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-800/60'
                    }`}>
                      {cls.importance} importance
                    </span>
                  </div>
                  {cls.excerpt && cls.excerpt !== 'Information Not Found In Document' && (
                    <blockquote className="my-3 p-3.5 bg-[var(--surface-2)] rounded border-l-4 border-[var(--border-strong)] font-mono text-[11.5px] text-[var(--text-primary)] font-semibold italic leading-relaxed">
                      "{cls.excerpt}"
                    </blockquote>
                  )}
                  <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                    <span className="font-semibold text-[var(--text-primary)]">Explanation:</span> {cls.explanation}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)] italic">No clause metrics found.</p>
          )}
        </div>
      )}

      {/* Tab Content 3: Red Flags */}
      {activeTab === 'flags' && (
        <div className="card p-6">
          <h3 className="font-display font-semibold text-sm mb-6 text-[var(--text-primary)] flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-500" />
            Identified Risks & Red Flags
          </h3>
          {analysis.redFlags && analysis.redFlags.length > 0 ? (
            <div className="space-y-4">
              {analysis.redFlags.map((flag, i) => (
                <div key={i} className="p-5 bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-xl">
                  <div className="flex justify-between items-start gap-4">
                    <h4 className="font-bold text-sm text-red-700 dark:text-red-400 flex items-center gap-2">
                      <ShieldAlert size={16} /> {flag.title || 'Red Flag'}
                    </h4>
                    <span className="text-[10px] font-bold uppercase bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 px-2 py-0.5 rounded">
                      {flag.severity} severity
                    </span>
                  </div>
                  
                  {flag.excerpt && flag.excerpt !== 'Information Not Found In Document' && (
                    <blockquote className="my-2.5 p-3.5 bg-[var(--surface-2)] rounded border-l-4 border-red-500 font-mono text-[11.5px] text-[var(--text-primary)] font-semibold italic">
                      "{flag.excerpt}"
                    </blockquote>
                  )}

                  <div className="grid-2 gap-4 mt-3 text-xs">
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">Explanation of Risk:</p>
                      <p className="text-[var(--text-secondary)] leading-relaxed mt-0.5">{flag.risk}</p>
                    </div>
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">Potential Consequences:</p>
                      <p className="text-[var(--text-secondary)] leading-relaxed mt-0.5">{flag.consequences}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <CheckCircle size={40} className="mx-auto text-green-500 mb-2" />
              <p className="font-semibold text-sm">No red flags detected!</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">This agreement appears to follow standard fair parameters.</p>
            </div>
          )}
        </div>
      )}

      {/* Tab Content 4: Obligations & Dates */}
      {activeTab === 'obligations' && (
        <div className="space-y-6">
          {/* Financial Obligations */}
          <div className="card p-6">
            <h3 className="font-display font-semibold text-sm mb-4 text-[var(--text-primary)] flex items-center gap-2">
              <DollarSign size={18} className="text-yellow-500" />
              Financial Obligations & Penalties
            </h3>
            {analysis.financialObligations && analysis.financialObligations.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)] text-[var(--text-muted)] font-bold">
                      <th className="py-2.5">Obligation Description</th>
                      <th className="py-2.5">Amount</th>
                      <th className="py-2.5">Trigger Terms</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.financialObligations.map((ob, i) => (
                      <tr key={i} className="border-b border-[var(--border)] font-medium">
                        <td className="py-3 pr-4 text-[var(--text-primary)] font-semibold">{ob.description}</td>
                        <td className="py-3 pr-4"><span className={ob.amount.includes('Not Found') ? 'text-[var(--text-muted)] italic' : 'hl-amount'}>{ob.amount}</span></td>
                        <td className="py-3 text-[var(--text-secondary)] leading-relaxed">{ob.terms}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">No financial metrics detected.</p>
            )}
          </div>

          {/* Important Dates */}
          <div className="card p-6">
            <h3 className="font-display font-semibold text-sm mb-4 text-[var(--text-primary)] flex items-center gap-2">
              <Calendar size={18} className="text-teal-500" />
              Critical Timeframes & Deadlines
            </h3>
            {analysis.importantDates && analysis.importantDates.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)] text-[var(--text-muted)] font-bold">
                      <th className="py-2.5">Significance</th>
                      <th className="py-2.5">Critical Date</th>
                      <th className="py-2.5">Impact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.importantDates.map((dt, i) => (
                      <tr key={i} className="border-b border-[var(--border)] font-medium">
                        <td className="py-3 pr-4 text-[var(--text-primary)] font-semibold">{dt.description}</td>
                        <td className="py-3 pr-4"><span className={dt.date.includes('Not Found') ? 'text-[var(--text-muted)] italic' : 'hl-date'}>{dt.date}</span></td>
                        <td className="py-3 text-[var(--text-secondary)] leading-relaxed">{dt.significance}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">No dates or milestones detected.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab Content 5: Missing Clauses */}
      {activeTab === 'compliance' && (
        <div className="card p-6">
          <h3 className="font-display font-semibold text-sm mb-4 text-[var(--text-primary)] flex items-center gap-2">
            <HelpCircle size={18} className="text-purple-500" />
            Missing Clauses & Protective Exclusions
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mb-6 leading-relaxed">
            AI has scanned the contract for key clauses that are typical for this document type but are currently missing. Adding these clauses can protect you from liabilities.
          </p>

          {analysis.missingClauses && analysis.missingClauses.length > 0 ? (
            <div className="space-y-4">
              {analysis.missingClauses.map((mc, i) => (
                <div key={i} className="p-4 bg-[var(--surface-2)] rounded border-l-4 border-purple-500 text-xs">
                  <h4 className="font-bold text-sm text-[var(--text-primary)] mb-1">{mc.clause}</h4>
                  <p className="text-[var(--text-secondary)] leading-relaxed mt-1">{mc.explanation}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)] italic">No critical missing clauses detected.</p>
          )}
        </div>
      )}

      {/* Tab Content 6: Extracted Skills */}
      {activeTab === 'skills' && (
        <div className="card p-6">
          <h3 className="font-display font-semibold text-sm mb-4 text-[var(--text-primary)]">Extracted Resume Skills</h3>
          <p className="text-xs text-[var(--text-secondary)] mb-6">
            The AI has parsed the profile and extracted hard skills and soft skills automatically.
          </p>
          <div className="flex flex-wrap gap-2.5">
            {analysis.extractedSkills && analysis.extractedSkills.length > 0 ? (
              analysis.extractedSkills.map((skill, i) => (
                <span
                  key={i}
                  className="bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-blue-150 dark:border-teal-900/60 font-semibold px-3.5 py-1.5 rounded-full text-xs hover:scale-105 transition"
                >
                  {skill}
                </span>
              ))
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">No skills extracted from this profile.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab Content 7: ATS Score & Feedback */}
      {activeTab === 'ats' && (
        <div className="grid-1 md:grid-[1fr_2fr] gap-6 items-start">
          {/* Progress Circular Ring */}
          <div className="card p-6 flex flex-col items-center justify-center text-center">
            <h4 className="font-display font-semibold text-xs text-[var(--text-muted)] uppercase tracking-wider mb-6">Match Metric</h4>
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" stroke="var(--border)" strokeWidth="8" fill="transparent" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke={analysis.atsScore >= 80 ? '#10B981' : analysis.atsScore >= 50 ? '#F59E0B' : '#EF4444'}
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * (analysis.atsScore || 0)) / 100}
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-3xl font-extrabold text-[var(--text-primary)]">{analysis.atsScore || 0}%</span>
                <span className="text-[10px] block text-[var(--text-muted)] font-bold uppercase mt-0.5">COMPATIBILITY</span>
              </div>
            </div>
            <p className="text-xs font-semibold text-[var(--text-secondary)] mt-6 leading-relaxed">
              {analysis.atsScore >= 80 ? '🎉 Excellent resume matching profile!' : analysis.atsScore >= 60 ? '⚡ Strong match, but recommends keywords optimization.' : '⚠️ Low score comparison. Please address critical issues.'}
            </p>
          </div>

          {/* Feedback details */}
          <div className="card p-6">
            <h3 className="font-display font-semibold text-sm mb-4 text-[var(--text-primary)]">Improvement Suggestions & Changes</h3>
            {analysis.resumeFeedback && analysis.resumeFeedback.length > 0 ? (
              <div className="space-y-4">
                {analysis.resumeFeedback.map((fb, i) => (
                  <div key={i} className="p-4 bg-[var(--surface-2)] rounded border-l-4 border-yellow-500 text-xs">
                    <span className="font-bold text-[10px] uppercase text-yellow-700 bg-yellow-100 dark:bg-yellow-950/40 dark:text-yellow-400 px-2 py-0.5 rounded">
                      {fb.category || 'Feedback'}
                    </span>
                    <p className="font-bold text-sm text-[var(--text-primary)] mt-2">{fb.issue}</p>
                    <p className="text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                      <span className="font-bold text-[var(--text-primary)]">Suggested improvement:</span> {fb.suggestion}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">No specific issues or improvements generated.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab Content 8: Candidate Contacts */}
      {activeTab === 'contact' && (
        <div className="card p-6 max-w-xl">
          <h3 className="font-display font-semibold text-sm mb-4 text-[var(--text-primary)]">Candidate Contact Information</h3>
          <div className="space-y-3.5 text-xs text-[var(--text-secondary)] font-medium">
            <div className="p-3 bg-[var(--surface-2)] rounded border border-[var(--border)]">
              <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Contact Name</span>
              <p className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">{analysis.contactInfo?.name || 'Information Not Found In Document'}</p>
            </div>
            <div className="p-3 bg-[var(--surface-2)] rounded border border-[var(--border)]">
              <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Email Address</span>
              <p className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">{analysis.contactInfo?.email || 'Information Not Found In Document'}</p>
            </div>
            <div className="p-3 bg-[var(--surface-2)] rounded border border-[var(--border)]">
              <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Phone Number</span>
              <p className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">{analysis.contactInfo?.phone || 'Information Not Found In Document'}</p>
            </div>
            <div className="p-3 bg-[var(--surface-2)] rounded border border-[var(--border)]">
              <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Websites & Links</span>
              <p className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">{analysis.contactInfo?.links || 'Information Not Found In Document'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 9: Action Items & Caveats (Contracts) */}
      {activeTab === 'checklist' && (
        <div className="space-y-6">
          {/* Action checklist */}
          <div className="card p-6">
            <h3 className="font-display font-semibold text-sm mb-4 text-[var(--text-primary)]">Interactive Contract Checklist</h3>
            <p className="text-xs text-[var(--text-secondary)] mb-4 leading-relaxed">
              Check off tasks as you complete them to track obligations chronologically.
            </p>
            {analysis.actionItems && analysis.actionItems.length > 0 ? (
              <>
                <div className="mb-4">
                  <div className="flex justify-between text-[11px] font-bold text-[var(--text-secondary)] mb-1.5">
                    <span>Checklist Progress</span>
                    <span>
                      {analysis.actionItems.filter((_, idx) => checkedItems[idx]).length} / {analysis.actionItems.length} completed
                    </span>
                  </div>
                  <div className="progress-wrap">
                    <div
                      className="progress-bar"
                      style={{
                        width: `${Math.round(
                          (analysis.actionItems.filter((_, idx) => checkedItems[idx]).length / analysis.actionItems.length) * 100
                        )}%`
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-2.5">
                {analysis.actionItems.map((act, i) => (
                  <label
                    key={i}
                    className={`flex items-start gap-3 p-3 bg-[var(--surface-2)] rounded border border-[var(--border)] cursor-pointer text-xs font-semibold select-none hover:bg-slate-100/50 dark:hover:bg-slate-800/40 transition ${checkedItems[i] ? 'opacity-50 line-through' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={!!checkedItems[i]}
                      onChange={() => toggleCheck(i)}
                      className="mt-0.5 w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
                    />
                    <span className="text-[var(--text-primary)]">{act}</span>
                  </label>
                ))}
              </div>
              </>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">No daily operational checklist items extracted.</p>
            )}
          </div>

          {/* Hidden Caveats */}
          <div className="card p-6 border-l-4 border-amber-500">
            <h3 className="font-display font-semibold text-sm mb-4 text-[var(--text-primary)] flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500 animate-bounce" /> Hidden Caveats & Warn Clauses
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mb-4">
              AI flags hidden auto-renewal clauses, unilateral edits, or hidden interest fees:
            </p>
            {analysis.hiddenCaveats && analysis.hiddenCaveats.length > 0 ? (
              <div className="space-y-2.5">
                {analysis.hiddenCaveats.map((cav, i) => (
                  <div
                    key={i}
                    className="p-3 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-lg text-xs leading-relaxed text-amber-800 dark:text-amber-300 font-semibold"
                  >
                    {cav}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">No hidden traps or caveats detected.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisResultPage;
