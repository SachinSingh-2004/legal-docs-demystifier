import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Sparkles,
  Languages,
  MessageSquare,
  ToggleLeft,
  ArrowRight,
  CheckCircle,
  Scale,
  UploadCloud,
  FileSearch,
  AlertTriangle,
  GraduationCap,
  Briefcase,
  Gavel,
  Users,
  ChevronDown,
  FileCheck2,
  ShieldCheck,
  Clock
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const demoClauses = [
  {
    id: 'penalty',
    label: 'Penalty Clause',
    risk: 'High Risk',
    riskClass: 'risk-high',
    legalese:
      '"In the event of premature termination by the Employee prior to completion of twenty-four (24) months, liquidated damages equivalent to INR 1,50,000 shall become immediately payable without set-off."',
    plain:
      'If you leave the job before completing 2 years, the company can ask you to pay ₹1,50,000 right away.',
    action: 'Negotiate a lower bond amount, pro-rata reduction, or confirm enforceability under local labor law.'
  },
  {
    id: 'renewal',
    label: 'Auto-Renewal',
    risk: 'Medium Risk',
    riskClass: 'risk-medium',
    legalese:
      '"This Agreement shall automatically renew for successive twelve (12) month terms unless either party delivers written notice of non-renewal not less than sixty (60) days prior to expiration."',
    plain:
      'Your contract renews automatically for another full year unless you cancel in writing at least 60 days early.',
    action: 'Set a calendar reminder 75 days before expiry or ask to reduce notice to 30 days.'
  },
  {
    id: 'nda',
    label: 'NDA Scope',
    risk: 'Low Risk',
    riskClass: 'risk-low',
    legalese:
      '"Confidential Information excludes information independently developed without reference to Disclosing Party materials or generally available to the public through no fault of Recipient."',
    plain:
      'You are not blamed for sharing information that is already public or ideas you built completely on your own.',
    action: 'This is a standard, balanced carve-out that protects both parties fairly.'
  }
];

const landingFaqs = [
  {
    q: 'What types of documents can I analyze?',
    a: 'Rental & lease deeds, job offer letters, employment contracts, NDAs, loan agreements, insurance policies, terms of service, legal notices, and resumes/CVs (with ATS scoring).'
  },
  {
    q: 'Is my uploaded document private and secure?',
    a: 'Yes. Every document is scoped strictly to your authenticated JWT account. You can permanently delete any document from your Dashboard with one click.'
  },
  {
    q: 'Does it support Hindi and Hinglish?',
    a: 'Yes! One click translates full analysis reports into Hindi (हिन्दी), and AI Document Chat replies in English, Hindi, or Hinglish.'
  },
  {
    q: 'Do I need a credit card to get started?',
    a: 'No. Create a free account and start analyzing documents, running What-If simulations, and chatting with AI right away.'
  }
];

const LandingPage = () => {
  const { user } = useAuth();
  const [activeDemo, setActiveDemo] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  const currentDemo = demoClauses[activeDemo];

  const docTypes = [
    'Rental & Lease Deeds',
    'Job Offer Letters',
    'NDAs & Confidentiality',
    'Loan & Insurance Policies',
    'Freelance Agreements',
    'Terms of Service',
    'Resumes & CVs (ATS)'
  ];

  const features = [
    {
      icon: <Shield size={22} />,
      bg: 'fi-blue',
      title: 'Evidence-Based Summaries',
      desc: 'Never hallucinates. Generates clear executive & plain-language breakdowns tied directly to exact document quotes.'
    },
    {
      icon: <AlertTriangle size={22} />,
      bg: 'fi-red',
      title: 'Red-Flag & Risk Scoring',
      desc: 'Flags hidden penalties, unilateral clauses, auto-renewals, and missing protections with Low / Medium / High severity.'
    },
    {
      icon: <MessageSquare size={22} />,
      bg: 'fi-purple',
      title: 'Citation-Backed AI Chat',
      desc: 'Ask follow-up questions in natural language and get structured, ChatGPT-grade answers grounded in your file.'
    },
    {
      icon: <ToggleLeft size={22} />,
      bg: 'fi-teal',
      title: 'What-If Risk Simulator',
      desc: 'Test changes to payment terms, notice periods, or penalties to see immediately how risk shifts before negotiating.'
    },
    {
      icon: <Languages size={22} />,
      bg: 'fi-amber',
      title: 'English & Hindi Translation',
      desc: 'Switch any full legal report between English and Hindi (हिन्दी) with one click while keeping exact clause accuracy.'
    },
    {
      icon: <FileCheck2 size={22} />,
      bg: 'fi-green',
      title: 'Resume ATS & Skill Audit',
      desc: 'Upload a CV with an optional job description to get an ATS match score, extracted skills, and tailored improvement feedback.'
    }
  ];

  const personas = [
    {
      icon: <GraduationCap size={20} />,
      color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
      title: 'Students & Graduates',
      desc: 'Understand campus placement offer letters, bonds, internships, and optimize resumes for ATS.'
    },
    {
      icon: <Briefcase size={20} />,
      color: 'bg-amber-100 text-emerald-700 dark:bg-indigo-900/40 dark:text-indigo-300',
      title: 'Founders & Freelancers',
      desc: 'Spot risky payment clauses, IP transfers, and liability traps in client contracts before signing.'
    },
    {
      icon: <Gavel size={20} />,
      color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
      title: 'Legal Professionals',
      desc: 'Accelerate first-pass document review with structured clauses, obligations, and missing-clause checks.'
    },
    {
      icon: <Users size={20} />,
      color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
      title: 'Everyday Readers & Seniors',
      desc: 'Translate dense rental leases, bank terms, and insurance policies into patient, jargon-free language.'
    }
  ];

  return (
    <div className="w-full overflow-hidden">
      {/* Split SaaS Hero */}
      <section className="relative gradient-hero text-white py-16 sm:py-24 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 bg-white/10 rounded-full blur-3xl"></div>
        <div className="pointer-events-none absolute bottom-0 right-0 w-96 h-96 bg-amber-300/15 rounded-full blur-3xl"></div>

        <div className="container relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-xs font-semibold text-teal-50 mb-6">
              <Sparkles size={14} className="text-amber-300" />
              <span>AI-Powered Legal & Contract Intelligence</span>
            </div>

            <h1 className="font-display font-extrabold text-4xl sm:text-5xl xl:text-[3.4rem] leading-[1.08] tracking-tight text-white mb-5">
              Understand every clause{' '}
              <span className="text-gold-gradient">before you sign.</span>
            </h1>

            <p className="text-base sm:text-lg text-teal-100 max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed">
              Upload any contract, offer letter, lease, or resume. Get plain-language summaries, red-flag alerts, risk scores, Hindi translations, and citation-backed AI chat in seconds.
            </p>

            <div className="flex flex-col sm:flex-row gap-3.5 justify-center lg:justify-start mb-8">
              {user ? (
                <Link
                  to="/dashboard"
                  className="btn btn-lg bg-white text-teal-900 hover:bg-teal-50 font-bold border-none shadow-xl flex items-center justify-center gap-2"
                >
                  Go to Dashboard <ArrowRight size={18} />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="btn btn-lg bg-white text-teal-900 hover:bg-teal-50 font-bold border-none shadow-xl flex items-center justify-center gap-2"
                  >
                    Analyze a Document Free <ArrowRight size={18} />
                  </Link>
                  <Link
                    to="/login"
                    className="btn btn-lg bg-white/10 text-white border border-white/35 hover:bg-white/20 backdrop-blur-sm font-semibold"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center lg:justify-start text-xs font-medium text-teal-100">
              <span className="inline-flex items-center gap-1.5"><CheckCircle size={14} className="text-emerald-300" /> Free to start</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-300" /> Private & encrypted</span>
              <span className="inline-flex items-center gap-1.5"><Clock size={14} className="text-emerald-300" /> Results in seconds</span>
            </div>
          </div>

          {/* Right Live Product Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100 shadow-2xl border border-white/40 p-5 sm:p-6 backdrop-blur-md">
              {/* Mock Top Bar */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                    <Scale size={18} />
                  </div>
                  <div>
                    <p className="font-display font-bold text-sm text-slate-900 dark:text-white">Employment_Offer_2026.pdf</p>
                    <p className="text-[11px] text-slate-500">Analyzed • Student View • EN / HI</p>
                  </div>
                </div>
                <span className="risk-badge risk-medium text-[10px]">Medium Risk</span>
              </div>

              {/* Mini KPI Row */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="p-3 rounded-xl bg-teal-50 dark:bg-slate-800 border border-teal-100 dark:border-slate-700 text-center">
                  <p className="text-[10px] font-bold uppercase text-teal-700 dark:text-teal-300">Confidence</p>
                  <p className="text-lg font-display font-extrabold text-teal-950 dark:text-white">98%</p>
                </div>
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900/50 text-center">
                  <p className="text-[10px] font-bold uppercase text-red-700 dark:text-red-300">Red Flags</p>
                  <p className="text-lg font-display font-extrabold text-red-800 dark:text-red-200">2</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/50 text-center">
                  <p className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Key Clauses</p>
                  <p className="text-lg font-display font-extrabold text-emerald-800 dark:text-emerald-200">7</p>
                </div>
              </div>

              {/* Mock Red Flag Card */}
              <div className="p-4 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-800 dark:text-red-300">
                    <AlertTriangle size={14} /> 24-Month Service Bond Detected
                  </span>
                  <span className="text-[10px] font-bold uppercase bg-red-100 text-red-800 px-2 py-0.5 rounded-full">High</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  Leaving before 24 months triggers a <strong>₹1,50,000</strong> repayment penalty. Consider asking for a pro-rata clause before signing.
                </p>
              </div>

              {/* Mock Chat Snippet */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-brand-mesh text-white flex items-center justify-center shrink-0">
                  <Sparkles size={13} />
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  <p className="font-bold text-teal-800 dark:text-teal-300 mb-0.5">AI Document Chat</p>
                  "Notice period is <strong>60 days</strong>. Would you like me to draft a polite negotiation email to reduce it to 30 days?"
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Documents Trust Bar */}
      <section className="py-6 bg-[var(--surface)] border-b border-[var(--border)]">
        <div className="container">
          <p className="text-center text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-4">
            Built for the documents you read every day
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            {docTypes.map((doc, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)]"
              >
                <CheckCircle size={13} className="text-teal-600" />
                {doc}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Before / After Demo */}
      <section className="section bg-[var(--bg)] bg-surface-texture">
        <div className="container max-w-5xl">
          <div className="text-center mb-10">
            <span className="inline-block px-3 py-1 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200 text-[11px] font-bold uppercase tracking-wider mb-3">
              Interactive Preview
            </span>
            <h2 className="font-display font-bold text-[var(--text-primary)] mb-2">
              Legal Jargon → Plain English
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-xl mx-auto">
              See how Demystifier translates intimidating contract clauses into crystal-clear explanations and action steps.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {demoClauses.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveDemo(idx)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeDemo === idx
                    ? 'bg-teal-700 text-white shadow-md'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:border-teal-400'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card p-6 border-l-4 border-slate-400">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Original Legal Clause
                </span>
                <span className={`risk-badge ${currentDemo.riskClass}`}>{currentDemo.risk}</span>
              </div>
              <p className="text-sm italic font-mono text-[var(--text-primary)] leading-relaxed bg-[var(--surface-2)] p-4 rounded-xl border border-[var(--border)]">
                {currentDemo.legalese}
              </p>
            </div>

            <div className="card p-6 border-l-4 border-teal-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300 block mb-3">
                Demystifier Plain-English View
              </span>
              <p className="text-sm font-semibold text-[var(--text-primary)] leading-relaxed mb-4">
                {currentDemo.plain}
              </p>
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50 text-xs text-emerald-900 dark:text-emerald-200">
                <strong className="block mb-0.5">Recommended Action:</strong>
                {currentDemo.action}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section bg-[var(--surface)] border-y border-[var(--border)]">
        <div className="container max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="font-display font-bold text-[var(--text-primary)] mb-2">How It Works</h2>
            <p className="text-sm text-[var(--text-secondary)]">Three simple steps from confusing PDF to clear decision.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: <UploadCloud size={22} />,
                title: 'Upload Your File',
                desc: 'Drop any PDF, DOCX, TXT, or scanned document and choose your view (Student, Business, Lawyer, or Senior).'
              },
              {
                step: '02',
                icon: <FileSearch size={22} />,
                title: 'AI Risk Audit',
                desc: 'Our pipeline extracts text (with OCR if scanned), audits key clauses, scores risk, and flags deadlines & costs.'
              },
              {
                step: '03',
                icon: <MessageSquare size={22} />,
                title: 'Ask, Simulate & Export',
                desc: 'Chat with your document, simulate contract edits, translate to Hindi, or save an executive PDF report.'
              }
            ].map((item) => (
              <div key={item.step} className="card p-6 relative card-hover">
                <span className="font-display text-3xl font-extrabold text-teal-100 dark:text-teal-900/50 absolute top-4 right-5 select-none">
                  {item.step}
                </span>
                <div className="w-11 h-11 rounded-xl bg-brand-mesh text-white flex items-center justify-center mb-4 shadow-sm">
                  {item.icon}
                </div>
                <h3 className="font-bold text-base text-[var(--text-primary)] mb-2">{item.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6-Feature Grid */}
      <section className="section bg-[var(--bg)]">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="font-display font-bold text-[var(--text-primary)] mb-2">
              Everything You Need to Review Confidently
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl mx-auto">
              A complete suite of legal document intelligence and career resume tools in one clean workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="card p-6 card-hover">
                <div className={`feature-icon-wrap ${f.bg} text-white`}>{f.icon}</div>
                <h3 className="font-bold text-base text-[var(--text-primary)] mb-2">{f.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who It's For (Personas) */}
      <section className="section bg-[var(--surface)] border-y border-[var(--border)]">
        <div className="container">
          <div className="text-center mb-10">
            <h2 className="font-display font-bold text-[var(--text-primary)] mb-2">Tailored Views for Every Reader</h2>
            <p className="text-sm text-[var(--text-secondary)]">Switch perspectives so the explanation matches your exact goals.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {personas.map((p, i) => (
              <div key={i} className="p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-teal-400 transition">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3.5 ${p.color}`}>
                  {p.icon}
                </div>
                <h3 className="font-bold text-sm text-[var(--text-primary)] mb-1.5">{p.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="section bg-[var(--bg)]">
        <div className="container max-w-3xl">
          <div className="text-center mb-10">
            <h2 className="font-display font-bold text-[var(--text-primary)] mb-2">Frequently Asked Questions</h2>
            <p className="text-sm text-[var(--text-secondary)]">Quick answers on security, supported files, and accuracy.</p>
          </div>

          <div className="space-y-3">
            {landingFaqs.map((item, idx) => {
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
                      className={`shrink-0 text-teal-600 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border)]">
                      <p className="pt-3">{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="section gradient-hero text-white text-center py-16">
        <div className="container-md flex flex-col items-center">
          <h2 className="font-display font-bold mb-4 text-white">Protect Yourself Before You Sign</h2>
          <p className="text-sm text-teal-100 max-w-xl mb-7 leading-relaxed">
            Spot every liability, deadline, and hidden cost in seconds. Join Legal Docs Demystifier and review documents with confidence.
          </p>
          <Link
            to={user ? '/upload' : '/register'}
            className="btn btn-lg bg-white hover:bg-teal-50 text-teal-900 font-bold border-none shadow-xl flex items-center gap-2"
          >
            {user ? 'Upload a Document Now' : 'Get Started Free'} <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
