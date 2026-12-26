import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, FileText, HelpCircle, ChevronDown, CheckCircle, AlertTriangle, Lock } from 'lucide-react';

const faqs = [
  {
    q: 'Are my uploaded contracts and resumes kept private?',
    a: 'Yes. Every uploaded document is linked strictly to your authenticated account using JWT access and refresh tokens. Other users cannot access your documents, analyses, or chat history, and you can permanently delete any document from your Dashboard at any time.'
  },
  {
    q: 'Is this a replacement for a licensed lawyer?',
    a: 'No. Legal Docs Demystifier provides AI-generated summaries, red-flag alerts, and educational breakdowns to help you understand documents faster and ask smarter questions. Always consult a qualified lawyer for binding legal advice or high-stakes contracts.'
  },
  {
    q: 'Which file formats are supported?',
    a: 'You can upload PDF, DOCX, DOC, TXT, and scanned image documents. Built-in OCR (Tesseract) automatically extracts text from scanned PDFs and photos.'
  },
  {
    q: 'How accurate is the AI Document Chat?',
    a: 'Every chat response is grounded strictly in the extracted text of your uploaded document, includes source excerpts, and explicitly flags when a requested detail is not present in the file rather than inventing answers.'
  },
  {
    q: 'Can I translate contract summaries into Hindi?',
    a: 'Yes. Inside any Analysis Report, switch seamlessly between English (EN) and Hindi (हिन्दी) with one click, preserving clause meanings and risk details.'
  },
  {
    q: 'What does the What-If Risk Simulator do?',
    a: 'It lets you propose changes to contract terms (such as notice period, late penalty, or security deposit) and instantly evaluates how your risk level shifts before you negotiate.'
  }
];

const LegalPage = ({ type = 'faq' }) => {
  const [openFaq, setOpenFaq] = useState(0);

  const meta = {
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'How Legal Docs Demystifier handles, protects, and deletes your data.',
      icon: <Shield size={22} />
    },
    terms: {
      title: 'Terms of Service',
      subtitle: 'Guidelines and disclaimers for using our AI document analysis platform.',
      icon: <FileText size={22} />
    },
    faq: {
      title: 'Frequently Asked Questions',
      subtitle: 'Everything you need to know about privacy, accuracy, formats, and features.',
      icon: <HelpCircle size={22} />
    }
  };

  const current = meta[type] || meta.faq;

  return (
    <div className="container py-10 max-w-4xl animate-fade-in">
      {/* Header Banner */}
      <div className="card p-7 mb-8 bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-700 text-white border-none shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
            {current.icon}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            {current.title}
          </h1>
        </div>
        <p className="text-sm text-blue-100 max-w-2xl">{current.subtitle}</p>

        <div className="flex flex-wrap gap-2 mt-5">
          <Link
            to="/faq"
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              type === 'faq'
                ? 'bg-white text-blue-900'
                : 'bg-white/15 text-white border border-white/25 hover:bg-white/25'
            }`}
          >
            Help & FAQ
          </Link>
          <Link
            to="/privacy"
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              type === 'privacy'
                ? 'bg-white text-blue-900'
                : 'bg-white/15 text-white border border-white/25 hover:bg-white/25'
            }`}
          >
            Privacy Policy
          </Link>
          <Link
            to="/terms"
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              type === 'terms'
                ? 'bg-white text-blue-900'
                : 'bg-white/15 text-white border border-white/25 hover:bg-white/25'
            }`}
          >
            Terms of Service
          </Link>
        </div>
      </div>

      {/* Content */}
      {type === 'faq' && (
        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="card border border-[var(--border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left bg-transparent hover:bg-[var(--surface-2)] transition cursor-pointer"
                >
                  <span className="font-semibold text-sm text-[var(--text-primary)]">{item.q}</span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-blue-600 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-0 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border)]">
                    <p className="pt-3.5">{item.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {type === 'privacy' && (
        <div className="card p-7 space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200 text-xs">
            <Lock size={16} className="shrink-0 mt-0.5" />
            <span>
              <strong>Your data stays yours.</strong> Documents are only processed to generate your requested analysis, translations, simulations, and chat replies.
            </span>
          </div>

          <section>
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] mb-2">1. Information We Collect</h2>
            <p>We store your account name, email address, securely hashed password (bcrypt), uploaded document text/metadata, generated analysis reports, simulations, and chat history strictly tied to your account ID.</p>
          </section>

          <section>
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] mb-2">2. How Documents Are Processed</h2>
            <p>Extracted document text is sent to configured AI providers solely to fulfill your analysis, translation, What-If, or Q&A request. We do not sell, rent, or publish your uploaded files.</p>
          </section>

          <section>
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] mb-2">3. Security Controls</h2>
            <ul className="space-y-2 mt-2">
              <li className="flex items-center gap-2"><CheckCircle size={14} className="text-emerald-600 shrink-0" /> Short-lived JWT access tokens + database-backed refresh tokens.</li>
              <li className="flex items-center gap-2"><CheckCircle size={14} className="text-emerald-600 shrink-0" /> Password hashing via bcrypt — plain-text passwords are never stored.</li>
              <li className="flex items-center gap-2"><CheckCircle size={14} className="text-emerald-600 shrink-0" /> API rate limiting and strict per-user document ownership checks.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] mb-2">4. Data Deletion</h2>
            <p>You can permanently delete any uploaded document from your Dashboard, which also removes its associated analysis records and stored vector entries.</p>
          </section>
        </div>
      )}

      {type === 'terms' && (
        <div className="card p-7 space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/50 text-amber-900 dark:text-amber-200 text-xs">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>
              <strong>Not Legal Advice:</strong> Legal Docs Demystifier is an AI educational and productivity tool, not a law firm or substitute for licensed legal counsel.
            </span>
          </div>

          <section>
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] mb-2">1. Informational Use Only</h2>
            <p>Summaries, risk scores, red flags, simulations, and chatbot answers are generated automatically from uploaded content and general principles. Verify critical decisions with a licensed attorney before signing binding agreements.</p>
          </section>

          <section>
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] mb-2">2. Acceptable Use</h2>
            <p>You agree to upload only documents you own or have permission to analyze, and not to upload malicious files, attempt unauthorized access, or abuse API rate limits.</p>
          </section>

          <section>
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] mb-2">3. Account Responsibility</h2>
            <p>You are responsible for keeping your login credentials secure and for activity performed under your account.</p>
          </section>

          <section>
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] mb-2">4. Service Availability</h2>
            <p>We strive for reliable uptime, though third-party AI or cloud hosting providers may occasionally experience temporary rate limits or maintenance windows.</p>
          </section>
        </div>
      )}
    </div>
  );
};

export default LegalPage;
