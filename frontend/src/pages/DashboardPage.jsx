import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import {
  FileText,
  MessageSquare,
  AlertTriangle,
  Layers,
  Trash2,
  Calendar,
  HardDrive,
  ArrowRight,
  ShieldAlert,
  Search,
  RefreshCw,
  UploadCloud,
  CheckCircle2,
  Sparkles,
  GitCompare,
  X
} from 'lucide-react';
import toast from '../utils/toast';

const DashboardPage = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [docToDelete, setDocToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/analyze/history');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch dashboard history');

      setDocuments(data.documents || []);
      setAnalyses(data.analyses || []);
    } catch (err) {
      toast.error(err.message || 'Error loading dashboard history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const confirmDeleteDoc = async () => {
    if (!docToDelete) return;
    try {
      setDeleting(true);
      const res = await apiFetch(`/api/analyze/document/${docToDelete._id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete document');

      toast.success('Document deleted successfully');
      setDocToDelete(null);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const getRiskColor = (level) => {
    const l = (level || '').toLowerCase();
    if (l === 'high') return 'risk-high';
    if (l === 'medium') return 'risk-medium';
    return 'risk-low';
  };

  const getFormattedSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // KPI metrics
  const stats = useMemo(() => {
    const highRiskCount = analyses.filter(a => (a.riskLevel || '').toLowerCase() === 'high').length;
    const avgConfidence =
      analyses.length > 0
        ? Math.round(
            (analyses.reduce((sum, a) => sum + (a.confidenceScore || 0.9), 0) / analyses.length) * 100
          )
        : 0;
    const readyDocs = documents.filter(d => d.status === 'ready').length;
    return {
      totalDocs: documents.length,
      readyDocs,
      totalAnalyses: analyses.length,
      highRiskCount,
      avgConfidence
    };
  }, [documents, analyses]);

  // Filtered documents & analyses
  const q = searchQuery.trim().toLowerCase();

  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      if (!q) return true;
      return (
        (doc.fileName || '').toLowerCase().includes(q) ||
        (doc.documentType || '').toLowerCase().includes(q)
      );
    });
  }, [documents, q]);

  const filteredAnalyses = useMemo(() => {
    return analyses.filter(an => {
      const name = (an.documentId?.fileName || 'Deleted Document').toLowerCase();
      const persona = (an.persona || '').toLowerCase();
      const matchesSearch = !q || name.includes(q) || persona.includes(q);
      const isResume =
        an.analysis &&
        (an.analysis.atsScore !== null ||
          (an.analysis.documentType || '').toLowerCase().includes('resume'));
      const risk = (an.riskLevel || 'low').toLowerCase();

      if (!matchesSearch) return false;
      if (riskFilter === 'all') return true;
      if (riskFilter === 'resume') return !!isResume;
      return risk === riskFilter;
    });
  }, [analyses, q, riskFilter]);

  const firstName = (user?.name || 'there').split(' ')[0];

  return (
    <div className="container py-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-7">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
            Welcome back, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            Manage your documents, review AI risk audits, and launch Q&A or What-If simulations.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
          <button
            type="button"
            onClick={fetchDashboardData}
            className="btn btn-secondary btn-sm flex items-center gap-1.5"
            disabled={loading}
            title="Refresh dashboard"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <Link
            to="/compare"
            className="btn btn-secondary btn-sm flex items-center gap-1.5"
            title="Compare two documents side by side"
          >
            <GitCompare size={14} />
            <span>Compare</span>
          </Link>
          <Link to="/upload" className="btn btn-primary btn-sm flex-1 sm:flex-none flex items-center justify-center gap-2 shadow-sm">
            <UploadCloud size={15} /> Upload Document
          </Link>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <div className="card p-5 border border-[var(--border)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Documents</span>
            <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 flex items-center justify-center">
              <FileText size={16} />
            </div>
          </div>
          <p className="font-display text-2xl font-extrabold text-[var(--text-primary)]">{stats.totalDocs}</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{stats.readyDocs} ready for chat</p>
        </div>

        <div className="card p-5 border border-[var(--border)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Reports</span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-emerald-700 dark:bg-indigo-900/40 dark:text-indigo-300 flex items-center justify-center">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <p className="font-display text-2xl font-extrabold text-[var(--text-primary)]">{stats.totalAnalyses}</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">AI audits generated</p>
        </div>

        <div className="card p-5 border border-[var(--border)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">High Risk</span>
            <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 flex items-center justify-center">
              <AlertTriangle size={16} />
            </div>
          </div>
          <p className="font-display text-2xl font-extrabold text-[var(--text-primary)]">{stats.highRiskCount}</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">Flagged for review</p>
        </div>

        <div className="card p-5 border border-[var(--border)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Confidence</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 flex items-center justify-center">
              <Sparkles size={16} />
            </div>
          </div>
          <p className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            {stats.totalAnalyses > 0 ? `${stats.avgConfidence}%` : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">Average AI score</p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="card p-4 mb-7 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between border border-[var(--border)]">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="form-input pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl"
            placeholder="Search documents, types, or personas..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'high', label: 'High Risk' },
            { id: 'medium', label: 'Medium Risk' },
            { id: 'low', label: 'Low Risk' },
            { id: 'resume', label: 'Resumes' }
          ].map(f => (
            <button
              key={f.id}
              type="button"
              onClick={() => setRiskFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                riskFilter === f.id
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-[var(--surface-2)] text-[var(--text-secondary)] hover:bg-teal-50 hover:text-teal-800 dark:hover:bg-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid-2 mt-4">
          <div className="card p-6">
            <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-1/3 mb-4 animate-pulse"></div>
            <div className="space-y-3">
              <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"></div>
              <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"></div>
            </div>
          </div>
          <div className="card p-6">
            <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-1/3 mb-4 animate-pulse"></div>
            <div className="space-y-3">
              <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"></div>
              <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid-2">
          {/* Left panel: Uploaded Documents list */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                <FileText size={18} className="text-teal-600" />
                Uploaded Documents ({filteredDocuments.length})
              </h3>
              <Link to="/upload" className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline">
                + Add new
              </Link>
            </div>

            {filteredDocuments.length === 0 ? (
              <div className="text-center py-12 px-4 rounded-xl bg-[var(--surface-2)] border border-dashed border-[var(--border-strong)]">
                <FileText size={40} className="mx-auto text-[var(--text-muted)] mb-3" />
                <p className="font-semibold text-sm text-[var(--text-primary)]">
                  {documents.length === 0 ? 'No uploaded files yet' : 'No matching documents'}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-1 mb-4 max-w-xs mx-auto">
                  {documents.length === 0
                    ? 'Upload offer letters, rental agreements, NDAs, or resumes to get instant AI insights.'
                    : 'Try clearing your search term to see all uploaded documents.'}
                </p>
                {documents.length === 0 && (
                  <Link to="/upload" className="btn btn-primary btn-sm">Upload Your First File</Link>
                )}
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1">
                {filteredDocuments.map((doc) => (
                  <div
                    key={doc._id}
                    className="p-4 bg-[var(--surface-2)] rounded-xl border border-[var(--border)] flex justify-between items-center gap-3 hover:border-teal-300 dark:hover:border-teal-700 transition"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-[10px] capitalize text-teal-700 bg-teal-100 dark:bg-teal-900/40 dark:text-teal-300 px-2 py-0.5 rounded-full shrink-0">
                          {doc.documentType || 'General'}
                        </span>
                        <h4 className="font-semibold text-sm truncate text-[var(--text-primary)]" title={doc.fileName}>
                          {doc.fileName}
                        </h4>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)] font-medium">
                        <span className="flex items-center gap-1"><HardDrive size={11} /> {getFormattedSize(doc.fileSize)}</span>
                        <span className="flex items-center gap-1">
                          <Calendar size={11} /> {new Date(doc.uploadDate).toLocaleDateString()}
                        </span>
                        <span>
                          <span className={`font-bold capitalize ${doc.status === 'ready' ? 'text-emerald-600' : doc.status === 'processing' ? 'text-teal-500 animate-pulse' : 'text-red-500'}`}>
                            ● {doc.status}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {doc.status === 'ready' && (
                        <>
                          <Link
                            to={`/chat/${doc._id}`}
                            className="btn btn-secondary btn-icon btn-sm text-teal-600 hover:bg-teal-50"
                            title="AI Document Chat"
                          >
                            <MessageSquare size={15} />
                          </Link>
                          <Link
                            to={`/whatif/${doc._id}`}
                            className="btn btn-secondary btn-icon btn-sm text-purple-600 hover:bg-purple-50"
                            title="What-If Simulation"
                          >
                            <Layers size={15} />
                          </Link>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setDocToDelete(doc)}
                        className="btn btn-secondary btn-icon btn-sm text-red-600 hover:bg-red-50"
                        title="Delete Document"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right panel: Analysis Reports History */}
          <div className="card p-6">
            <h3 className="font-display font-bold text-sm mb-4 text-[var(--text-primary)] flex items-center gap-2">
              <ShieldAlert size={18} className="text-red-600" />
              Analysis History ({filteredAnalyses.length})
            </h3>

            {filteredAnalyses.length === 0 ? (
              <div className="text-center py-12 px-4 rounded-xl bg-[var(--surface-2)] border border-dashed border-[var(--border-strong)]">
                <ShieldAlert size={40} className="mx-auto text-[var(--text-muted)] mb-3" />
                <p className="font-semibold text-sm text-[var(--text-primary)]">
                  {analyses.length === 0 ? 'No reports available yet' : 'No reports match this filter'}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {analyses.length === 0
                    ? 'Reports generate automatically once your uploaded file finishes processing.'
                    : 'Switch filter pills or clear the search bar to see more reports.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1">
                {filteredAnalyses.map((an) => {
                  const hasDoc = !!an.documentId;
                  const name = hasDoc ? an.documentId.fileName : 'Deleted Document';
                  const date = new Date(an.createdAt).toLocaleDateString();
                  const isResume =
                    an.analysis &&
                    (an.analysis.atsScore !== null ||
                      (an.analysis.documentType || '').toLowerCase().includes('resume'));
                  return (
                    <div
                      key={an._id}
                      className="p-4 bg-[var(--surface-2)] rounded-xl border border-[var(--border)] flex justify-between items-center gap-3 hover:border-teal-300 dark:hover:border-teal-700 transition"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isResume ? (
                            <>
                              <span className={`risk-badge font-bold text-[10px] ${an.analysis.atsScore >= 80 ? 'bg-green-100 text-green-800' : an.analysis.atsScore >= 50 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                ATS: {an.analysis.atsScore || 0}% Match
                              </span>
                              <span className="text-[10px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full uppercase">
                                CV Profile
                              </span>
                            </>
                          ) : (
                            <>
                              <span className={`risk-badge ${getRiskColor(an.riskLevel)}`}>
                                {an.riskLevel} Risk
                              </span>
                              <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 dark:bg-slate-700 dark:text-slate-100 dark:border-slate-600 px-2 py-0.5 rounded-full capitalize">
                                {an.persona} View
                              </span>
                            </>
                          )}
                          <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 dark:bg-slate-700 dark:text-slate-100 dark:border-slate-600 px-2 py-0.5 rounded-full uppercase">
                            {an.language}
                          </span>
                        </div>
                        <h4 className="font-semibold text-sm mt-1.5 truncate text-[var(--text-primary)]" title={name}>
                          {name}
                        </h4>
                        {an.analysis && an.analysis.extractedSkills?.length > 0 && (
                          <p className="text-[10.5px] text-[var(--text-secondary)] font-medium mt-1 truncate">
                            Skills: {an.analysis.extractedSkills.slice(0, 4).join(', ')}
                            {an.analysis.extractedSkills.length > 4 && '...'}
                          </p>
                        )}
                        <p className="text-[11px] text-[var(--text-muted)] mt-1 font-medium flex items-center gap-1">
                          <Calendar size={11} /> {date} • Confidence: {(an.confidenceScore * 100).toFixed(0)}%
                        </p>
                      </div>

                      {hasDoc ? (
                        <Link
                          to={`/analysis/${an._id}`}
                          className="btn btn-primary btn-sm flex items-center gap-1 shrink-0"
                        >
                          View <ArrowRight size={14} />
                        </Link>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)] italic">Expired</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {docToDelete && (
        <div className="modal-backdrop">
          <div className="modal border border-[var(--border)] max-w-md">
            <div className="modal-header mb-3">
              <h3 className="modal-title text-lg text-[var(--text-primary)] flex items-center gap-2">
                <Trash2 size={18} className="text-red-600" /> Delete Document?
              </h3>
              <button
                type="button"
                onClick={() => setDocToDelete(null)}
                className="modal-close"
                aria-label="Close modal"
                disabled={deleting}
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-5">
              Are you sure you want to permanently delete{' '}
              <strong className="text-[var(--text-primary)]">{docToDelete.fileName}</strong>?
              This will also remove its AI analyses, chat history, and stored embeddings.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDocToDelete(null)}
                className="btn btn-secondary btn-sm"
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteDoc}
                className="btn btn-danger btn-sm"
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Yes, Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
