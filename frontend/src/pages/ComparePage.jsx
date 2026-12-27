import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import {
  GitCompare,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
  Trophy,
  UploadCloud
} from 'lucide-react';
import toast from '../utils/toast';

const ComparePage = () => {
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docAId, setDocAId] = useState('');
  const [docBId, setDocBId] = useState('');
  const [focus, setFocus] = useState('');
  const [comparing, setComparing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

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
          {/* Executive Verdict */}
          <div className="card p-6 border-l-4 border-l-teal-600">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Trophy size={18} className="text-amber-500" />
                <h2 className="font-display font-bold text-base text-[var(--text-primary)]">
                  Executive Verdict
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-teal-100 text-teal-900 border border-teal-200 dark:bg-teal-900/40 dark:text-teal-200">
                  Best Fit: {result.comparison.verdict || 'Context Dependent'}
                </span>
                {result.comparison.overallShift && (
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200 dark:bg-amber-900/40 dark:text-amber-200">
                    {result.comparison.overallShift}
                  </span>
                )}
              </div>
            </div>
            <p className="text-sm text-[var(--text-primary)] font-medium leading-relaxed mb-2">
              {result.comparison.summary}
            </p>
            {result.comparison.verdictReason && (
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                <strong>Why:</strong> {result.comparison.verdictReason}
              </p>
            )}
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
        </div>
      )}
    </div>
  );
};

export default ComparePage;
