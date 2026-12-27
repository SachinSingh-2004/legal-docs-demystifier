import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import MarkdownMessage from '../components/MarkdownMessage';
import {
  GitCompare,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
  Trophy,
  UploadCloud,
  MessageSquare,
  Send,
  Copy,
  Check,
  Volume2,
  Square,
  Trash2,
  Award
} from 'lucide-react';
import toast from '../utils/toast';

const QUICK_FOLLOWUPS = [
  'Which document is safer or better for me overall, and why?',
  'List the exact financial or numeric differences side-by-side',
  'What hidden risks or missing details should I watch out for?',
  'Explain the final conclusion in simple Hindi / Hinglish'
];

const ComparePage = () => {
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docAId, setDocAId] = useState('');
  const [docBId, setDocBId] = useState('');
  const [focus, setFocus] = useState('');
  const [comparing, setComparing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // Follow-up Q&A states
  const [followUps, setFollowUps] = useState([]);
  const [followUpInput, setFollowUpInput] = useState('');
  const [askingFollowUp, setAskingFollowUp] = useState(false);
  const [followUpError, setFollowUpError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const followUpEndRef = useRef(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (followUps.length > 0) {
      followUpEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [followUps, askingFollowUp]);

  useEffect(() => {
    const loadDocs = async () => {
      try {
        setLoadingDocs(true);
        const res = await apiFetch('/api/analyze/history');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load documents');
        const readyDocs = (data.documents || []).filter(d => d.status === 'ready');
        setDocuments(readyDocs);
        if (readyDocs.length >= 2) {
          setDocAId(readyDocs[0]._id);
          setDocBId(readyDocs[1]._id);
        } else if (readyDocs.length === 1) {
          setDocAId(readyDocs[0]._id);
        }
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoadingDocs(false);
      }
    };
    loadDocs();
  }, []);

  const handleCompare = async (e) => {
    e.preventDefault();
    setError('');
    if (!docAId || !docBId) {
      setError('Please select two documents to compare.');
      return;
    }
    if (docAId === docBId) {
      setError('Please choose two different documents.');
      return;
    }

    setComparing(true);
    setResult(null);
    setFollowUps([]);
    setFollowUpError('');
    setFollowUpInput('');
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
    }
    try {
      const res = await apiFetch('/api/compare', {
        method: 'POST',
        body: JSON.stringify({ docAId, docBId, focus }),
        timeoutMs: 45000
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Comparison failed');
      setResult(data);
      toast.success('Comparison complete!');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setComparing(false);
    }
  };

  const askFollowUp = async (customQuestion) => {
    const q = (typeof customQuestion === 'string' ? customQuestion : followUpInput).trim();
    if (!q || !result || askingFollowUp) return;

    setFollowUpError('');
    setFollowUpInput('');
    const nextHistory = [...followUps, { role: 'user', content: q }];
    setFollowUps(nextHistory);
    setAskingFollowUp(true);

    try {
      const compSummary = [
        result.comparison?.finalConclusion,
        result.comparison?.verdict ? `Verdict: ${result.comparison.verdict}` : '',
        result.comparison?.summary
      ]
        .filter(Boolean)
        .join(' | ');

      const res = await apiFetch('/api/compare/followup', {
        method: 'POST',
        body: JSON.stringify({
          docAId: result.docA.id,
          docBId: result.docB.id,
          question: q,
          comparisonSummary: compSummary,
          history: followUps.slice(-6)
        }),
        timeoutMs: 45000
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to answer follow-up question');

      setFollowUps(prev => [...prev, { role: 'assistant', content: data.answer }]);
    } catch (err) {
      setFollowUpError(err.message);
      toast.error(err.message);
    } finally {
      setAskingFollowUp(false);
    }
  };

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(prev => (prev === idx ? null : prev)), 1800);
    } catch {
      toast.error('Copy failed');
    }
  };

  const handleSpeak = (text, idx) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      toast.error('Read Aloud is not supported in this browser.');
      return;
    }
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    window.speechSynthesis.cancel();
    const clean = String(text || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#*_`>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const utter = new SpeechSynthesisUtterance(clean);
    const hasDevanagari = /[\u0900-\u097F]/.test(clean);
    utter.lang = hasDevanagari ? 'hi-IN' : 'en-IN';
    utter.rate = 1.0;
    utter.onend = () => setSpeakingIdx(null);
    utter.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utter);
  };

  const getWinnerLabel = (comp, docA, docB) => {
    const v = (comp?.verdict || '').trim();
    const vl = v.toLowerCase();
    if (vl === 'document a' || vl === 'a') return docA?.fileName || 'Document A';
    if (vl === 'document b' || vl === 'b') return docB?.fileName || 'Document B';
    return v || 'Context Dependent';
  };

  const impactStyle = (impact) => {
    const v = (impact || '').toLowerCase();
    if (v === 'high') return 'bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-900/40 dark:text-rose-200';
    if (v === 'medium') return 'bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-900/40 dark:text-amber-200';
    return 'bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200';
  };

  return (
    <div className="container py-8 max-w-5xl animate-fade-in">
      {/* Header Banner */}
      <div className="card p-7 mb-7 bg-brand-mesh text-white border-none shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
            <GitCompare size={22} className="text-amber-300" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Compare Documents Side-by-Side
          </h1>
        </div>
        <p className="text-sm text-teal-100 max-w-2xl">
          Instantly compare two job offers, old vs. revised contracts, two rental leases, or a resume vs. job description with AI precision.
        </p>
      </div>

      {/* Selector Card */}
      <div className="card p-6 mb-7 border border-[var(--border)]">
        {loadingDocs ? (
          <div className="py-10 text-center">
            <div className="spinner mx-auto mb-3"></div>
            <p className="text-xs text-[var(--text-muted)] font-semibold">Loading your uploaded documents...</p>
          </div>
        ) : documents.length < 2 ? (
          <div className="text-center py-10 px-4">
            <FileText size={42} className="mx-auto text-[var(--text-muted)] mb-3" />
            <h3 className="font-display font-bold text-base text-[var(--text-primary)] mb-1">
              Upload at least 2 documents to compare
            </h3>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto mb-5">
              You currently have {documents.length} analyzed document{documents.length === 1 ? '' : 's'}. Upload one more to run side-by-side AI comparison.
            </p>
            <Link to="/upload" className="btn btn-primary btn-sm inline-flex items-center gap-2">
              <UploadCloud size={15} /> Upload Document
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCompare} className="space-y-5">
            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800/60 dark:text-red-200 rounded-xl flex items-start gap-2 text-xs font-semibold">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="form-label text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300 mb-1.5">
                  Document A (First / Original)
                </label>
                <select
                  className="form-input form-select rounded-xl text-xs font-semibold bg-[var(--surface-2)] py-3"
                  value={docAId}
                  onChange={e => setDocAId(e.target.value)}
                >
                  {documents.map(doc => (
                    <option key={doc._id} value={doc._id}>
                      {doc.fileName} ({doc.documentType || 'General'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1.5">
                  Document B (Second / Revised)
                </label>
                <select
                  className="form-input form-select rounded-xl text-xs font-semibold bg-[var(--surface-2)] py-3"
                  value={docBId}
                  onChange={e => setDocBId(e.target.value)}
                >
                  {documents.map(doc => (
                    <option key={doc._id} value={doc._id}>
                      {doc.fileName} ({doc.documentType || 'General'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="form-label text-xs font-semibold mb-1.5">
                Comparison Goal (Optional)
              </label>
              <input
                type="text"
                className="form-input rounded-xl text-xs py-2.5"
                placeholder="e.g. Which job offer is better overall? / What changed in the revised agreement?"
                value={focus}
                onChange={e => setFocus(e.target.value)}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="btn btn-primary flex items-center gap-2 shadow-md"
                disabled={comparing}
              >
                {comparing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Comparing Documents...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Compare with AI
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Comparison Report */}
      {result && result.comparison && (
        <div className="space-y-6 animate-fade-in">
          {/* Highlighted Final Conclusion Hero Card */}
          <div className="relative rounded-3xl overflow-hidden shadow-xl border-2 border-amber-400/80 dark:border-amber-500/70 bg-brand-mesh text-white">
            <div className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-amber-300/20 blur-3xl"></div>
            <div className="pointer-events-none absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-emerald-300/20 blur-3xl"></div>

            <div className="relative p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-300 text-teal-950 font-extrabold text-[11px] uppercase tracking-wider shadow-sm">
                  <Award size={14} />
                  <span>Final Conclusion</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {result.comparison.overallShift && (
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white backdrop-blur-sm">
                      Shift: {result.comparison.overallShift}
                    </span>
                  )}
                  <a
                    href="#compare-followup"
                    className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/95 text-teal-900 hover:bg-amber-200 transition inline-flex items-center gap-1 shadow-sm"
                  >
                    <MessageSquare size={12} /> Ask Further
                  </a>
                </div>
              </div>

              {/* Winner / Recommendation Spotlight */}
              <div className="flex items-start gap-4 p-4 sm:p-5 rounded-2xl bg-white/12 border border-amber-300/40 backdrop-blur-sm mb-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-300 text-teal-950 flex items-center justify-center shrink-0 shadow-md">
                  <Trophy size={24} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider font-bold text-amber-200 mb-0.5">
                    Recommended Verdict • {result.comparison.verdict || 'Context Dependent'}
                  </p>
                  <h2 className="font-display text-lg sm:text-2xl font-extrabold text-white break-words leading-snug">
                    {getWinnerLabel(result.comparison, result.docA, result.docB)}
                  </h2>
                  <p className="text-sm sm:text-[15px] text-amber-50 font-medium leading-relaxed mt-2">
                    {result.comparison.finalConclusion || result.comparison.verdictReason || result.comparison.summary}
                  </p>
                </div>
              </div>

              {/* Supporting Summary & Rationale */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-[13px]">
                <div className="p-3.5 rounded-xl bg-black/20 border border-white/15">
                  <p className="font-bold text-amber-200 uppercase text-[10px] tracking-wider mb-1">
                    Executive Summary
                  </p>
                  <p className="text-teal-50 leading-relaxed">{result.comparison.summary}</p>
                </div>
                {result.comparison.verdictReason && (
                  <div className="p-3.5 rounded-xl bg-black/20 border border-white/15">
                    <p className="font-bold text-emerald-200 uppercase text-[10px] tracking-wider mb-1">
                      Why This Conclusion
                    </p>
                    <p className="text-teal-50 leading-relaxed">{result.comparison.verdictReason}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Side-by-Side Table */}
          {Array.isArray(result.comparison.keyDifferences) && result.comparison.keyDifferences.length > 0 && (
            <div className="card p-6 overflow-hidden">
              <h3 className="font-display font-bold text-sm text-[var(--text-primary)] mb-4">
                Key Differences Matrix
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                  <thead>
                    <tr className="bg-[var(--surface-2)] text-[var(--text-primary)] border-b border-[var(--border-strong)]">
                      <th className="p-3 font-bold">Aspect</th>
                      <th className="p-3 font-bold text-teal-800 dark:text-teal-300">
                        A: {result.docA.fileName}
                      </th>
                      <th className="p-3 font-bold text-amber-800 dark:text-amber-300">
                        B: {result.docB.fileName}
                      </th>
                      <th className="p-3 font-bold">Impact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.comparison.keyDifferences.map((row, idx) => (
                      <tr key={idx} className="border-b border-[var(--border)] align-top">
                        <td className="p-3 font-bold text-[var(--text-primary)] whitespace-nowrap">
                          {row.area}
                        </td>
                        <td className={`p-3 text-[var(--text-secondary)] leading-relaxed ${row.favored === 'Document A' ? 'bg-emerald-50/60 dark:bg-emerald-950/20 font-medium text-[var(--text-primary)]' : ''}`}>
                          {row.docA}
                        </td>
                        <td className={`p-3 text-[var(--text-secondary)] leading-relaxed ${row.favored === 'Document B' ? 'bg-emerald-50/60 dark:bg-emerald-950/20 font-medium text-[var(--text-primary)]' : ''}`}>
                          {row.docB}
                        </td>
                        <td className="p-3">
                          <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${impactStyle(row.impact)}`}>
                            {row.impact || 'medium'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Unique Items + Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.isArray(result.comparison.uniqueItems) && result.comparison.uniqueItems.length > 0 && (
              <div className="card p-6">
                <h3 className="font-display font-bold text-sm text-[var(--text-primary)] mb-4">
                  Only In One Document
                </h3>
                <div className="space-y-3">
                  {result.comparison.uniqueItems.map((u, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-[var(--text-primary)]">{u.item}</span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200 shrink-0">
                          {u.presentIn}
                        </span>
                      </div>
                      <p className="text-[var(--text-secondary)] leading-relaxed">{u.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(result.comparison.recommendations) && result.comparison.recommendations.length > 0 && (
              <div className="card p-6">
                <h3 className="font-display font-bold text-sm text-[var(--text-primary)] mb-4 flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  Recommended Next Steps
                </h3>
                <ul className="space-y-2.5 text-xs sm:text-[13px] text-[var(--text-secondary)]">
                  {result.comparison.recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                      <span className="shrink-0 w-5 h-5 rounded-full bg-brand-mesh text-white text-[10px] font-bold flex items-center justify-center mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed text-[var(--text-primary)]">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Ask Further Questions Panel */}
          <div
            id="compare-followup"
            className="card p-6 border-2 border-teal-200 dark:border-teal-800/70 shadow-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-mesh text-white flex items-center justify-center shadow-sm">
                  <MessageSquare size={18} />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
                    Ask Further Questions About This Comparison
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[var(--text-secondary)]">
                    AI answers using <strong>{result.docA.fileName}</strong> and <strong>{result.docB.fileName}</strong> together
                  </p>
                </div>
              </div>
              {followUps.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFollowUps([]);
                    setFollowUpError('');
                    if (typeof window !== 'undefined' && window.speechSynthesis) {
                      window.speechSynthesis.cancel();
                      setSpeakingIdx(null);
                    }
                  }}
                  className="btn btn-secondary btn-sm flex items-center gap-1.5 text-xs"
                >
                  <Trash2 size={13} /> Clear
                </button>
              )}
            </div>

            {/* Quick Follow-Up Suggestions */}
            <div className="flex flex-wrap gap-2 mb-4">
              {QUICK_FOLLOWUPS.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={askingFollowUp}
                  onClick={() => askFollowUp(prompt)}
                  className="text-left text-[11px] sm:text-xs font-semibold px-3 py-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-800 dark:hover:bg-teal-900/60 transition cursor-pointer disabled:opacity-50"
                >
                  + {prompt}
                </button>
              ))}
            </div>

            {/* Conversation Thread */}
            {followUps.length > 0 && (
              <div className="space-y-4 mb-4 p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] max-h-[460px] overflow-y-auto">
                {followUps.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm px-4 py-2.5 bg-brand-mesh text-white text-xs sm:text-sm font-medium shadow-sm">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="w-full sm:max-w-[92%] rounded-2xl rounded-bl-sm px-4 py-3.5 bg-[var(--surface)] border border-[var(--border)] shadow-sm">
                        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--border)]">
                          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                            <Sparkles size={12} /> Comparison AI
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSpeak(msg.content, idx)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-[var(--surface-2)] hover:bg-teal-50 text-[var(--text-secondary)] hover:text-teal-700 dark:hover:bg-teal-900/40 transition cursor-pointer"
                              title={speakingIdx === idx ? 'Stop reading' : 'Read aloud'}
                            >
                              {speakingIdx === idx ? <Square size={10} /> : <Volume2 size={11} />}
                              <span>{speakingIdx === idx ? 'Stop' : 'Listen'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.content, idx)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-[var(--surface-2)] hover:bg-teal-50 text-[var(--text-secondary)] hover:text-teal-700 dark:hover:bg-teal-900/40 transition cursor-pointer"
                              title="Copy answer"
                            >
                              {copiedIdx === idx ? <Check size={11} /> : <Copy size={11} />}
                              <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                        </div>
                        <MarkdownMessage content={msg.content} />
                      </div>
                    )}
                  </div>
                ))}

                {askingFollowUp && (
                  <div className="flex justify-start">
                    <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)]">
                      <Loader2 size={14} className="animate-spin text-teal-600" />
                      <span>Analyzing both documents...</span>
                    </div>
                  </div>
                )}
                <div ref={followUpEndRef} />
              </div>
            )}

            {followUpError && (
              <div className="p-3 mb-3 bg-red-50 border border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800/60 dark:text-red-200 rounded-xl flex items-start gap-2 text-xs font-semibold">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{followUpError}</span>
              </div>
            )}

            {/* Input Form */}
            <form
              onSubmit={e => {
                e.preventDefault();
                askFollowUp();
              }}
              className="flex items-center gap-2.5"
            >
              <input
                type="text"
                className="form-input flex-1 rounded-xl text-xs sm:text-sm py-3 px-4"
                placeholder="Ask a follow-up question (e.g. Which clause is stricter? Compare notice period?)"
                value={followUpInput}
                onChange={e => setFollowUpInput(e.target.value)}
                disabled={askingFollowUp}
              />
              <button
                type="submit"
                disabled={askingFollowUp || !followUpInput.trim()}
                className="btn btn-primary py-3 px-5 rounded-xl flex items-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                {askingFollowUp ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <>
                    <Send size={14} />
                    <span className="hidden sm:inline">Ask</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComparePage;
