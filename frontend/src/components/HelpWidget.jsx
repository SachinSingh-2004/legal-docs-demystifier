import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, X, Send, CheckCircle, AlertCircle, Mail, Loader2, BookOpen } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../utils/api';
import toast from '../utils/toast';

const SUPPORT_EMAIL = 'legaldocsdemystifier@gmail.com';

const HelpWidget = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Question');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && user) {
      setName(prev => prev || user.name || '');
      setEmail(prev => prev || user.email || '');
    }
  }, [open, user]);

  useEffect(() => {
    const handleOpenEvent = () => setOpen(true);
    window.addEventListener('open-help-modal', handleOpenEvent);
    return () => window.removeEventListener('open-help-modal', handleOpenEvent);
  }, []);

  const handleClose = () => {
    setOpen(false);
    setError('');
    if (sent) {
      setSent(false);
      setMessage('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill in your name, email, and message.');
      return;
    }

    setSending(true);
    try {
      const res = await apiFetch('/api/support', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send message');

      setSent(true);
      toast.success('Support message sent!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating Help Button (bottom-left so it never overlaps Chat Send button) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="no-print fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-brand-mesh text-white font-semibold text-xs shadow-xl border border-amber-300/40 hover:scale-105 transition-transform cursor-pointer"
        aria-label="Help & Support"
        title="Need help? Send us a message"
      >
        <HelpCircle size={16} className="text-amber-300" />
        <span className="hidden sm:inline">Help</span>
      </button>

      {/* Support Modal */}
      {open && (
        <div className="modal-backdrop">
          <div className="modal border border-[var(--border)] max-w-md">
            <div className="modal-header mb-3">
              <div>
                <h3 className="modal-title text-lg text-[var(--text-primary)] flex items-center gap-2">
                  <HelpCircle size={20} className="text-teal-600" />
                  Help & Support
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Have a question, bug report, or feedback? Send us an email directly.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="modal-close"
                aria-label="Close help dialog"
              >
                <X size={16} />
              </button>
            </div>

            {sent ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 flex items-center justify-center">
                  <CheckCircle size={30} />
                </div>
                <h4 className="font-display font-bold text-base text-[var(--text-primary)]">Message Sent!</h4>
                <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto leading-relaxed">
                  Thanks for reaching out, <strong>{name}</strong>. We received your query and will reply to <strong>{email}</strong> shortly.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="btn btn-primary btn-sm mt-2"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800/60 dark:text-red-200 rounded-xl flex items-start gap-2 text-xs font-semibold">
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="form-label text-xs font-semibold mb-1">Your Name</label>
                    <input
                      type="text"
                      className="form-input rounded-xl py-2.5 text-xs"
                      placeholder="Full name"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label text-xs font-semibold mb-1">Your Email</label>
                    <input
                      type="email"
                      className="form-input rounded-xl py-2.5 text-xs"
                      placeholder="you@example.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label text-xs font-semibold mb-1">Topic</label>
                  <select
                    className="form-input form-select rounded-xl py-2.5 text-xs"
                    value={topic}
                    onChange={e => setTopic(e.target.value)}
                  >
                    <option value="General Question">General Question</option>
                    <option value="Technical Bug">Technical Bug / Error</option>
                    <option value="Feature Request">Feature Request</option>
                    <option value="Account & Login">Account & Login Help</option>
                  </select>
                </div>

                <div>
                  <label className="form-label text-xs font-semibold mb-1">Message</label>
                  <textarea
                    rows={4}
                    className="form-input rounded-xl py-2.5 text-xs resize-none"
                    placeholder="Describe your query or issue..."
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-full flex items-center justify-center gap-2 text-sm"
                  disabled={sending}
                >
                  {sending ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Sending...
                    </>
                  ) : (
                    <>
                      <Send size={15} /> Send Message
                    </>
                  )}
                </button>

                <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                  <Link
                    to="/faq"
                    onClick={handleClose}
                    className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    <BookOpen size={12} /> Browse FAQ
                  </Link>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Help: Legal Docs Demystifier')}`}
                    className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    <Mail size={12} /> {SUPPORT_EMAIL}
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default HelpWidget;
