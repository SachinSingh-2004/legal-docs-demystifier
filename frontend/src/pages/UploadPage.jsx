import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { UploadCloud, CheckCircle2, User, Briefcase, GraduationCap, Users, Languages, Loader2 } from 'lucide-react';
import toast from '../utils/toast';

const UploadPage = () => {
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [persona, setPersona] = useState('default');
  const [language, setLanguage] = useState('en');
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [jobDescription, setJobDescription] = useState('');
  const [documentType, setDocumentType] = useState('auto');

  const documentCategoryGroups = [
    {
      label: 'Recommended',
      items: [
        { id: 'auto', name: '✨ Auto-Detect Document Type (Recommended)' }
      ]
    },
    {
      label: 'Personal, Biodata & Identity',
      items: [
        { id: 'biodata', name: 'Marriage / Personal Biodata' },
        { id: 'resume', name: 'Resume / CV' },
        { id: 'cover_letter', name: 'Cover Letter / SOP' },
        { id: 'id_certificate', name: 'Passport / ID / Visa / Certificate' },
        { id: 'birth_marriage_cert', name: 'Birth / Marriage Certificate' },
        { id: 'recommendation', name: 'Letter of Recommendation' }
      ]
    },
    {
      label: 'Legal & Contracts',
      items: [
        { id: 'general', name: 'General Legal / Business Contract' },
        { id: 'nda', name: 'NDA / Confidentiality Agreement' },
        { id: 'service', name: 'Service / Freelance Agreement' },
        { id: 'mou', name: 'Memorandum of Understanding (MoU)' },
        { id: 'partnership', name: 'Partnership / Shareholders Agreement' },
        { id: 'affidavit', name: 'Affidavit / Power of Attorney' },
        { id: 'notice', name: 'Legal / Government Notice' },
        { id: 'terms', name: 'Terms & Conditions' },
        { id: 'privacy', name: 'Privacy Policy' }
      ]
    },
    {
      label: 'Real Estate & Property',
      items: [
        { id: 'property', name: 'Property Agreement / Sale Deed' },
        { id: 'rental', name: 'Rental / Lease Agreement' },
        { id: 'mortgage', name: 'Mortgage / Society Rules' }
      ]
    },
    {
      label: 'Employment & HR',
      items: [
        { id: 'offer', name: 'Job Offer Letter' },
        { id: 'employment', name: 'Employment Contract' },
        { id: 'experience', name: 'Experience / Relieving Letter' },
        { id: 'appraisal', name: 'Appraisal / Increment Letter' },
        { id: 'hr_policy', name: 'HR Policy / Employee Handbook' }
      ]
    },
    {
      label: 'Finance, Tax & Insurance',
      items: [
        { id: 'invoice', name: 'Invoice / Receipt / Quotation' },
        { id: 'payslip', name: 'Salary Slip / Payslip' },
        { id: 'bank', name: 'Bank Statement / Loan Agreement' },
        { id: 'tax', name: 'Tax Return / Form 16 / GST' },
        { id: 'insurance', name: 'Insurance Policy / Claim' }
      ]
    },
    {
      label: 'Medical & Health',
      items: [
        { id: 'medical_report', name: 'Medical / Lab Test Report' },
        { id: 'prescription', name: 'Prescription / Discharge Summary' }
      ]
    },
    {
      label: 'Academic, Tech & Business',
      items: [
        { id: 'project_report', name: 'Project Report / Whitepaper' },
        { id: 'research_paper', name: 'Research Paper / Thesis' },
        { id: 'marksheet', name: 'Marksheet / Academic Transcript' },
        { id: 'business_proposal', name: 'Business Proposal / Pitch Deck' },
        { id: 'product_spec', name: 'Product / Technical Specification' },
        { id: 'meeting_minutes', name: 'Meeting Minutes / Agenda' }
      ]
    },
    {
      label: 'Travel & Everyday',
      items: [
        { id: 'travel', name: 'Flight / Train / Hotel Ticket & Itinerary' },
        { id: 'warranty', name: 'Product Warranty / User Manual' },
        { id: 'other', name: 'Other Document' }
      ]
    }
  ];

  const personas = [
    { id: 'default', name: 'General Public', icon: <Users size={22} />, desc: 'Simple, direct overview. Balanced legal and risk insights.' },
    { id: 'student', name: 'Student', icon: <GraduationCap size={22} />, desc: 'Educational descriptions. Defines complex jargon in basic terms.' },
    { id: 'business', name: 'Business Owner', icon: <Briefcase size={22} />, desc: 'Focuses on financial costs, operational terms, and business impact.' },
    { id: 'lawyer', name: 'Legal Counsel', icon: <User size={22} />, desc: 'Technical assessment. Cites precedents, principles, and risks.' },
    { id: 'senior', name: 'Senior Citizen', icon: <Users size={22} />, desc: 'Clear, patient layout. Highlights protective rights and scams.' }
  ];

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    const allowed = ['pdf', 'docx', 'doc', 'txt', 'md', 'png', 'jpg', 'jpeg'];
    const ext = selectedFile.name.split('.').pop().toLowerCase();
    
    if (!allowed.includes(ext)) {
      toast.error(`Unsupported file type: .${ext}. Please upload a PDF, DOCX, TXT, or Image.`);
      return;
    }
    
    // limit size to 10MB
    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error('File size exceeds 10MB limit.');
      return;
    }

    setFile(selectedFile);
    toast.success(`File selected: ${selectedFile.name}`);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please choose a file to upload');
      return;
    }

    setSubmitting(true);
    setUploadProgress(20);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('persona', persona);
    formData.append('language', language);
    formData.append('jobDescription', jobDescription);
    formData.append('documentType', documentType);

    try {
      setUploadProgress(40);
      const res = await apiFetch('/api/analyze', {
        method: 'POST',
        body: formData
      });

      setUploadProgress(75);
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to complete document analysis');
      }

      setUploadProgress(100);
      toast.success('Document analyzed successfully!');
      
      // Redirect to the newly created analysis page
      navigate(`/analysis/${data.analysis._id}`);
    } catch (err) {
      toast.error(err.message || 'Error occurred during analysis');
      setUploadProgress(0);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-8 animate-fade-in max-w-4xl">
      <div className="text-center mb-8">
        <h2 className="font-display font-bold text-[var(--text-primary)]">Upload Document</h2>
        <p className="text-xs text-[var(--text-secondary)]">Choose a file, configure your analysis persona, and parse it in seconds.</p>
      </div>

      <form onSubmit={handleUploadSubmit} className="space-y-8">
        {/* File Drag and Drop */}
        <div className="card p-6">
          <h3 className="font-display font-semibold mb-4 text-sm text-[var(--text-primary)]">1. Choose File</h3>
          
          <div
            className={`upload-area ${dragActive ? 'drag-active' : ''}`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-input').click()}
          >
            <input
              type="file"
              id="file-input"
              className="hidden"
              onChange={handleChange}
              accept=".pdf,.docx,.doc,.txt,.md,.png,.jpg,.jpeg"
            />
            
            <div className="flex flex-col items-center">
              <UploadCloud size={48} className="upload-icon text-teal-500" />
              {file ? (
                <div className="text-center">
                  <p className="font-bold text-sm text-green-600 flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={16} /> Ready: {file.name}
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1">Click or drag another to replace</p>
                </div>
              ) : (
                <>
                  <p className="font-semibold text-sm text-[var(--text-primary)]">Drag and drop file here, or click to browse</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1.5">Supports PDF, DOCX, TXT, PNG, JPG (Max 10MB)</p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Document Type Dropdown */}
        <div className="card p-6">
          <h3 className="font-display font-semibold mb-2 text-sm text-[var(--text-primary)]">2. Select Document Category</h3>
          <p className="text-xs text-[var(--text-secondary)] mb-4">
            Leave on <strong>Auto-Detect</strong> for automatic AI classification across 35+ global categories (Biodata, Resume, Legal, Medical, Finance, Academic, Travel, and more).
          </p>
          <div className="form-group max-w-md mb-0">
            <select
              className="form-input form-select text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 text-[var(--text-primary)] cursor-pointer py-2.5"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
            >
              {documentCategoryGroups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.items.map((dt) => (
                    <option key={dt.id} value={dt.id}>
                      {dt.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>

        {/* Persona Select */}
        <div className="card p-6">
          <h3 className="font-display font-semibold mb-4 text-sm text-[var(--text-primary)]">3. Select Analysis Persona</h3>
          <div className="grid-2 md:grid-3 gap-4">
            {personas.map((p) => (
              <div
                key={p.id}
                onClick={() => setPersona(p.id)}
                className={`persona-card ${persona === p.id ? 'selected' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`persona-icon ${persona === p.id ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                    {p.icon}
                  </div>
                  <h4 className="font-bold text-sm text-[var(--text-primary)]">{p.name}</h4>
                </div>
                <p className="text-[10px] text-[var(--text-secondary)] mt-2 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Job Description (shown only for Auto-Detect or Resume / CV) */}
        {(documentType === 'resume' || documentType === 'auto') && (
          <div className="card p-6">
            <h3 className="font-display font-semibold mb-2 text-sm text-[var(--text-primary)]">
              Job Description Matching (Optional — for Resumes/CVs)
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mb-4 leading-relaxed">
              Uploading a Resume or CV? Paste a target Job Description below to calculate a tailored ATS match score and skill gap report. Leave blank for all other documents.
            </p>
            <textarea
              className="form-input w-full h-28 p-3 text-xs bg-[var(--surface-2)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 text-[var(--text-primary)] font-sans"
              placeholder="Paste target job role details here (optional)..."
              value={jobDescription}
              onChange={e => setJobDescription(e.target.value)}
            />
          </div>
        )}

        {/* Language Select */}
        <div className="card p-6">
          <h3 className="font-display font-semibold mb-4 text-sm text-[var(--text-primary)] flex items-center gap-2">
            <Languages size={18} className="text-teal-600" />
            3. Select Analysis Language
          </h3>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer font-medium text-xs">
              <input
                type="radio"
                name="language"
                value="en"
                checked={language === 'en'}
                onChange={() => setLanguage('en')}
                className="w-4 h-4 text-teal-600"
              />
              English
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-medium text-xs">
              <input
                type="radio"
                name="language"
                value="hi"
                checked={language === 'hi'}
                onChange={() => setLanguage('hi')}
                className="w-4 h-4 text-teal-600"
              />
              Hindi (हिन्दी)
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-col items-center">
          {submitting && (
            <div className="w-full max-w-md mb-4 text-center">
              <div className="progress-wrap mb-2">
                <div className="progress-bar" style={{ width: `${uploadProgress}%` }}></div>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] font-semibold flex items-center justify-center gap-2 animate-pulse">
                <Loader2 size={12} className="animate-spin" />
                {uploadProgress < 40 ? 'Uploading file...' : uploadProgress < 75 ? 'Running OCR & Vector Indexing...' : 'Generative Legal Brain analyzing... Please wait.'}
              </p>
            </div>
          )}
          
          <button
            type="submit"
            className="btn btn-primary btn-lg px-12 flex items-center gap-2"
            disabled={submitting}
          >
            {submitting ? 'Analyzing Contract...' : 'Demystify Now'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UploadPage;
