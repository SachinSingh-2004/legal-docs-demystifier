import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Globe, Mail } from 'lucide-react';
import BrandLogo from './BrandLogo';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="no-print border-t border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] mt-auto">
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[var(--border)]">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandLogo size={38} className="shrink-0 shadow-sm rounded-xl" />
              <span className="font-display font-bold text-lg text-[var(--text-primary)] tracking-tight">
                Legal Docs Demystifier
              </span>
            </Link>
            <p className="text-xs leading-relaxed max-w-sm text-[var(--text-secondary)]">
              AI-powered contract auditing, plain-language legal summaries, risk scoring, What-If simulations, and citation-backed document Q&A in English and Hindi.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-800/60">
                <ShieldCheck size={12} /> Encrypted JWT Sessions
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-900/30 dark:text-teal-200 dark:border-teal-800/60">
                <Globe size={12} /> English & हिन्दी
              </span>
            </div>
          </div>

          {/* Product Links */}
          <div className="md:col-span-2">
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-[var(--text-primary)] mb-3.5">
              Product
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li><Link to="/upload" className="hover:text-teal-700 dark:hover:text-teal-400 transition">Upload Document</Link></li>
              <li><Link to="/compare" className="hover:text-teal-700 dark:hover:text-teal-400 transition">Compare Documents</Link></li>
              <li><Link to="/dashboard" className="hover:text-teal-700 dark:hover:text-teal-400 transition">Dashboard</Link></li>
              <li><Link to="/settings" className="hover:text-teal-700 dark:hover:text-teal-400 transition">Account Settings</Link></li>
              <li><Link to="/faq" className="hover:text-teal-700 dark:hover:text-teal-400 transition">Help & FAQ</Link></li>
            </ul>
          </div>

          {/* Use Cases */}
          <div className="md:col-span-2">
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-[var(--text-primary)] mb-3.5">
              Use Cases
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li><span className="text-[var(--text-secondary)]">Rental & Lease Deeds</span></li>
              <li><span className="text-[var(--text-secondary)]">Job Offer Letters</span></li>
              <li><span className="text-[var(--text-secondary)]">NDAs & Contracts</span></li>
              <li><span className="text-[var(--text-secondary)]">Resume ATS Audits</span></li>
            </ul>
          </div>

          {/* Trust & Legal */}
          <div className="md:col-span-3">
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-[var(--text-primary)] mb-3.5">
              Trust & Legal
            </h4>
            <ul className="space-y-2.5 text-xs mb-4">
              <li><Link to="/privacy" className="hover:text-teal-700 dark:hover:text-teal-400 transition">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-teal-700 dark:hover:text-teal-400 transition">Terms of Service</Link></li>
              <li>
                <a href="mailto:legaldocsdemystifier@gmail.com" className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-400 transition">
                  <Mail size={12} /> Contact Support
                </a>
              </li>
            </ul>
            <p className="text-[10.5px] leading-relaxed p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 text-amber-900 dark:text-amber-200">
              <strong>Disclaimer:</strong> AI-generated analyses are for informational purposes only and do not constitute formal legal advice.
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <p>© {year} Legal Docs Demystifier. All rights reserved.</p>
          <p>Built with React, Node.js, MongoDB Atlas & AI Document Intelligence</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
