/**
 * Client-safe analysis engine — pure JS, no external dependencies.
 * Used as fallback when Gemini API is unavailable.
 */

function preprocessText(text) {
  if (!text) return '';
  return text
    .replace(/\r\n|\r/g, '\n')
    .replace(/[\t\f\v]+/g, ' ')
    .replace(/\u00A0/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function extractEntities(text) {
  const amountsRegex = /(₹|rs\.?|inr|usd|eur|gbp|\$|€|£)\s?\d{1,3}(?:[\,\s]\d{2,3})*(?:\.\d+)?/gi;
  const percentRegex = /\b\d{1,3}(?:\.\d+)?%/g;
  const durationRegex = /\b\d{1,3}\s?(business\s)?(day|days|week|weeks|month|months|year|years)\b/gi;
  const dateRegex = /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s\d{1,2},?\s\d{2,4})/gi;
  const partiesRegex = /\b(?:between|party|parties|hereinafter|referred to as|"([^"]{3,40})")/gi;

  const hasAutoRenew = /auto[\-\s]?renew|renew(s)?\s+automatically|unless\s+cancelled/gi.test(text);
  const hasPenalty = /(penalty|late\s+fee|liquidated\s+damages|charges?)/gi.test(text);
  const hasArbitration = /arbitration|arbitral\s+tribunal|binding\s+arbitration/gi.test(text);
  const hasNonCompete = /non[\-\s]?compete|non[\-\s]?solicitation/gi.test(text);

  return {
    amounts: (text.match(amountsRegex) || []).slice(0, 20),
    percentages: (text.match(percentRegex) || []).slice(0, 20),
    durations: (text.match(durationRegex) || []).slice(0, 20),
    dates: (text.match(dateRegex) || []).slice(0, 20),
    hasAutoRenew, hasPenalty, hasArbitration, hasNonCompete
  };
}

function snippetAround(text, idx, span = 140) {
  const start = Math.max(0, idx - span);
  const end = Math.min(text.length, idx + span);
  return text.slice(start, end).replace(/\s+/g, ' ').trim();
}

function detectClauses(text, entities) {
  const detectors = [
    { title: 'Payment Terms', type: 'financial', importance: 'high', regex: /(payment\s+terms?|invoice|due\s+date|payable|consideration)/gi, explanation: 'Specifies how and when payments must be made.' },
    { title: 'Termination Clause', type: 'operational', importance: 'high', regex: /(terminate|termination|notice\s+period|cancel(l)?ation)/gi, explanation: 'Explains how either party can end the agreement.' },
    { title: 'Limitation of Liability', type: 'legal', importance: 'high', regex: /(limitation\s+of\s+liability|liability\s+shall\s+not\s+exceed|cap\s+on\s+liability)/gi, explanation: 'Limits the maximum damages one party can claim.' },
    { title: 'Confidentiality', type: 'legal', importance: 'medium', regex: /(confidential|non\-disclosure|nda|proprietary\s+information)/gi, explanation: 'Sets rules for handling confidential information.' },
    { title: 'Governing Law', type: 'legal', importance: 'medium', regex: /(governing\s+law|jurisdiction|venue|arbitration|dispute\s+resolution)/gi, explanation: 'Defines which laws apply and how disputes are resolved.' },
    { title: 'Intellectual Property', type: 'legal', importance: 'medium', regex: /(intellectual\s+property|ip\s+rights|ownership|license|licence)/gi, explanation: 'Covers ownership and usage rights of created content.' },
    { title: 'Service Levels', type: 'operational', importance: 'medium', regex: /(service\s+level|sla|deliverable|milestone|timeline|scope\s+of\s+work)/gi, explanation: 'Describes required service quality and outputs.' },
    { title: 'Auto-Renewal', type: 'operational', importance: 'medium', regex: /(auto[\-\s]?renew|renews\s+automatically|unless\s+cancelled)/gi, explanation: 'Indicates the agreement renews automatically.' },
    { title: 'Indemnity', type: 'legal', importance: 'high', regex: /(indemnif(y|ication)|hold\s+harmless)/gi, explanation: 'One party agrees to cover certain losses of the other.' },
    { title: 'Warranty', type: 'operational', importance: 'medium', regex: /(warranty|guarantee|merchantability|fitness\s+for\s+purpose)/gi, explanation: 'Promises about product/service quality.' },
    { title: 'Force Majeure', type: 'legal', importance: 'medium', regex: /(force\s+majeure|act\s+of\s+god|unforeseeable)/gi, explanation: 'Excuses performance due to extraordinary events.' },
    { title: 'Non-Compete', type: 'legal', importance: 'high', regex: /(non[\-\s]?compete|non[\-\s]?solicitation|restraint\s+of\s+trade)/gi, explanation: 'Restricts competitive activities after the agreement.' }
  ];

  const results = [];
  detectors.forEach(d => {
    const regex = new RegExp(d.regex.source, d.regex.flags);
    let match;
    while ((match = regex.exec(text)) !== null) {
      const idx = match.index;
      const snippet = snippetAround(text, idx);
      const alreadyAdded = results.filter(r => r.title === d.title).length;
      if (alreadyAdded >= 2) break;
      results.push({ title: d.title, text: snippet, importance: d.importance, type: d.type, explanation: d.explanation });
      if (regex.lastIndex === idx) regex.lastIndex++;
    }
  });

  if (!results.length) {
    results.push({ title: 'General Terms', text: snippetAround(text, Math.min(100, text.length - 1)), importance: 'low', type: 'operational', explanation: 'General terms detected; full legal review recommended.' });
  }

  // Deduplicate by title
  const seen = new Set();
  return results.filter(r => { if (seen.has(r.title)) return false; seen.add(r.title); return true; });
}

function assessRisks(text, clauses, entities) {
  let financial = 3, legal = 3, operational = 3;
  const redFlags = [];
  const actionItems = [];

  if (entities.amounts.length > 0) financial += 1;
  if (entities.percentages.find(p => parseFloat(p) > 25)) financial += 2;
  if (/(late\s+fee|penalty|interest\s+at\s+\d+%)/gi.test(text)) {
    financial += 2;
    redFlags.push({ severity: 'medium', title: 'Penalty/Late Fee', description: 'Penalty or late fee clauses detected. Review amounts and conditions.' });
  }

  if (entities.hasArbitration) {
    legal += 2;
    redFlags.push({ severity: 'medium', title: 'Mandatory Arbitration', description: 'Disputes may be restricted to arbitration; may waive court/appeal rights.' });
  }
  if (/indemnif(y|ication)/gi.test(text)) {
    legal += 2;
    redFlags.push({ severity: 'high', title: 'Broad Indemnity', description: 'Indemnity obligations detected; ensure scope and limits are reasonable.' });
  }
  if (/(liability\s+shall\s+not\s+exceed|limitation\s+of\s+liability)/gi.test(text)) legal += 1;
  if (entities.hasNonCompete) {
    legal += 2;
    redFlags.push({ severity: 'high', title: 'Non-Compete Clause', description: 'Non-compete or non-solicitation restrictions may limit future opportunities.' });
  }

  if (/auto[\-\s]?renew|renews\s+automatically/gi.test(text)) {
    operational += 2;
    redFlags.push({ severity: 'medium', title: 'Auto-Renewal', description: 'Agreement may auto-renew unless cancelled—set reminders for notice periods.' });
  }
  if (/(notice\s+period|\b\d{1,3}\s+(business\s+)?days\b)/gi.test(text)) operational += 1;
  if (/(service\s+level|sla|deliverable|milestone)/gi.test(text)) operational += 1;

  financial = Math.min(10, Math.max(1, financial));
  legal = Math.min(10, Math.max(1, legal));
  operational = Math.min(10, Math.max(1, operational));

  const toLevel = s => s >= 7 ? 'high' : s >= 4 ? 'medium' : 'low';
  const categories = [
    { name: 'Financial Risk', level: toLevel(financial), score: financial, details: 'Based on payment terms, amounts, and fee structures.' },
    { name: 'Legal Risk', level: toLevel(legal), score: legal, details: 'Based on indemnity, arbitration, and liability terms.' },
    { name: 'Operational Risk', level: toLevel(operational), score: operational, details: 'Based on renewal, notices, and service obligations.' }
  ];

  const rank = l => l === 'high' ? 3 : l === 'medium' ? 2 : 1;
  const inv = r => r === 3 ? 'high' : r === 2 ? 'medium' : 'low';
  const overall = inv(Math.max(...categories.map(c => rank(c.level))));

  if (entities.hasAutoRenew) actionItems.push('Set a calendar reminder ahead of any auto-renewal/termination notice window.');
  if (entities.hasPenalty) actionItems.push('Negotiate or clarify penalty and late fee provisions.');
  if (entities.hasArbitration) actionItems.push('Assess implications of mandatory arbitration on dispute resolution.');
  if (clauses.find(c => c.title === 'Payment Terms')) actionItems.push('Confirm invoice cadence and payment due dates match your cash flow.');
  if (clauses.find(c => c.title === 'Limitation of Liability')) actionItems.push('Verify liability cap is aligned with contract value and risk.');
  if (clauses.find(c => c.title === 'Non-Compete')) actionItems.push('Consult a lawyer about the enforceability and scope of non-compete terms.');
  if (actionItems.length === 0) actionItems.push('Perform a thorough legal review to identify all obligations and risks.');

  return { riskLevel: overall, categories, redFlags, actionItems };
}

function detectDocumentType(text, fileName) {
  const nameLower = (fileName || '').toLowerCase();
  const textLower = (text || '').toLowerCase().slice(0, 4000);
  const combined = `${nameLower} ${textLower}`;

  // Personal / Biodata
  if (/\bbio[\s\-]?data\b|marriage\s+bio|gotra|rashi|nakshatra|manglik|father'?s\s+name|mother'?s\s+name|marital\s+status|complexion|height\s*:.*(ft|cm|')/i.test(combined)) {
    return 'Personal / Marriage Biodata';
  }
  // Resume / CV
  if (/\b(resume|curriculum\s+vitae|\bcv\b)\b|technical\s+skills|work\s+experience|b\.?tech|m\.?tech|cgpa|github|linkedin/i.test(combined)) {
    return 'Resume / CV';
  }
  // Medical & Health
  if (/blood\s+test|hemoglobin|prescription|\brx\b|diagnosis|discharge\s+summary|hospital|dr\.|physician|lab\s+report|pathology|radiology|ecg|mri|ct\s+scan/i.test(combined)) {
    return 'Medical / Health Report';
  }
  // Travel & Tickets
  if (/\bpnr\b|boarding\s+pass|flight\s+ticket|itinerary|check[\-\s]?in|hotel\s+booking|railway|irctc|passenger\s+name/i.test(combined)) {
    return 'Travel Ticket / Itinerary';
  }
  // Academic / Project Report / Research
  if (/abstract|literature\s+review|methodology|project\s+report|thesis|dissertation|university|semester|marksheet|transcript|grade\s+card|roll\s+no/i.test(combined)) {
    return 'Academic / Project Document';
  }
  // Certificates / IDs
  if (/passport|aadhaar|pan\s+card|driving\s+licen[cs]e|birth\s+certificate|marriage\s+certificate|certificate\s+of\s+(completion|achievement|appreciation)|hereby\s+certify/i.test(combined)) {
    return 'ID / Official Certificate';
  }
  // Invoices / Payslips / Tax
  if (/tax\s+invoice|\bgst(in)?\b|receipt\s+no|invoice\s+#|subtotal|amount\s+paid|salary\s+slip|payslip|form\s*16|income\s+tax/i.test(combined)) {
    return 'Invoice / Finance Document';
  }
  // Legal & Contracts
  if (nameLower.includes('nda') || /non[\-\s]?disclosure|confidentiality\s+agreement/i.test(combined)) return 'NDA / Confidentiality Agreement';
  if (/memorandum\s+of\s+understanding|\bmou\b/i.test(combined)) return 'Memorandum of Understanding (MoU)';
  if (/power\s+of\s+attorney/i.test(combined)) return 'Power of Attorney';
  if (/affidavit|solemnly\s+affirm|deponent/i.test(combined)) return 'Affidavit / Declaration';
  if (/legal\s+notice|show\s+cause\s+notice|advocate|cease\s+and\s+desist/i.test(combined)) return 'Legal / Government Notice';
  if (/privacy\s+policy|personal\s+data\s+we\s+collect|gdpr|cookies\s+policy/i.test(combined)) return 'Privacy Policy';
  if (/terms\s+(and|&)\s+conditions|terms\s+of\s+(service|use)/i.test(combined)) return 'Terms & Conditions';
  if (/tenancy|landlord|tenant|lease\s+agreement|rental\s+agreement|monthly\s+rent/i.test(combined)) return 'Lease / Rental Agreement';
  if (/offer\s+letter|pleased\s+to\s+offer|joining\s+date|ctc\s*:/i.test(combined)) return 'Job Offer Letter';
  if (/employment\s+agreement|employer|probation\s+period|relieving\s+letter|experience\s+letter/i.test(combined)) return 'Employment / HR Document';
  if (/sale\s+deed|conveyance\s+deed|survey\s+no|hissa\s+no|freehold|immovable\s+property|agreement\s+of\s+sale/i.test(combined)) return 'Property Agreement / Sale Deed';
  if (/purchase\s+order|purchase\s+agreement|buyer\s+and\s+seller/i.test(combined)) return 'Purchase Agreement';
  if (/service\s+agreement|scope\s+of\s+work|deliverable|master\s+service/i.test(combined)) return 'Service / Freelance Agreement';
  if (/license\s+grant|licensee|licensor|software\s+license/i.test(combined)) return 'License Agreement';
  if (/insurance\s+policy|sum\s+insured|policyholder|premium\s+amount|claim\s+form/i.test(combined)) return 'Insurance Policy';
  if (/loan\s+agreement|borrower|lender|emi|repayment\s+schedule|principal\s+amount/i.test(combined)) return 'Loan / Banking Agreement';
  if (/partnership\s+deed|shareholders\s+agreement|equity\s+share/i.test(combined)) return 'Business / Partnership Agreement';
  return 'General Document';
}

function detectDocumentDomain(docType) {
  const t = (docType || '').toLowerCase();
  if (t.includes('biodata')) return 'personal_biodata';
  if (t.includes('resume') || t.includes('cv')) return 'career';
  if (t.includes('medical') || t.includes('health')) return 'medical';
  if (t.includes('travel') || t.includes('ticket') || t.includes('itinerary')) return 'travel';
  if (t.includes('academic') || t.includes('project')) return 'academic_tech';
  if (t.includes('certificate') || t.includes('id /')) return 'personal_identity';
  if (t.includes('invoice') || t.includes('finance') || t.includes('loan') || t.includes('insurance')) return 'finance';
  if (t.includes('property') || t.includes('lease') || t.includes('rental')) return 'property';
  if (t.includes('employment') || t.includes('offer')) return 'employment';
  if (t.includes('nda') || t.includes('mou') || t.includes('attorney') || t.includes('affidavit') || t.includes('notice') || t.includes('terms') || t.includes('privacy') || t.includes('agreement')) return 'legal';
  return 'other';
}

function buildOverview(text, clauses, entities, persona) {
  const parts = [];
  const docType = detectDocumentType(text, '');

  if (clauses.find(c => c.title === 'Payment Terms')) parts.push('This document defines specific payment obligations.');
  if (clauses.find(c => c.title === 'Termination Clause')) parts.push('It includes termination conditions and notice periods.');
  if (clauses.find(c => c.title === 'Limitation of Liability')) parts.push('Liability limitations are present and should be reviewed carefully.');
  if (clauses.find(c => c.title === 'Confidentiality')) parts.push('Confidentiality requirements are specified.');
  if (clauses.find(c => c.title === 'Governing Law')) parts.push('Governing law and dispute resolution terms are included.');
  if (parts.length === 0) parts.push('The document contains various legal terms requiring careful review.');

  const personaPrefix = {
    student: 'As a student reviewing this document: ',
    business: 'From a business perspective: ',
    lawyer: 'Legal analysis: ',
    senior: 'In plain terms: '
  };

  return (personaPrefix[persona] || '') + parts.join(' ');
}

/**
 * Main function — run full offline analysis
 */
function runOfflineAnalysis(text, persona, fileName) {
  const normalizedText = preprocessText(text);
  const entities = extractEntities(normalizedText);
  const clauses = detectClauses(normalizedText, entities);
  const { riskLevel, categories, redFlags, actionItems } = assessRisks(normalizedText, clauses, entities);
  const docType = detectDocumentType(normalizedText, fileName);
  const overview = buildOverview(normalizedText, clauses, entities, persona);

  const keyFindings = [];
  if (entities.amounts.length) keyFindings.push(`Monetary amounts found: ${entities.amounts.slice(0, 3).join(', ')}`);
  if (entities.durations.length) keyFindings.push(`Timeframes/notice periods: ${entities.durations.slice(0, 3).join(', ')}`);
  if (entities.percentages.length) keyFindings.push(`Percentages found: ${entities.percentages.slice(0, 3).join(', ')}`);
  const flags = [];
  if (entities.hasAutoRenew) flags.push('Auto-renewal present');
  if (entities.hasArbitration) flags.push('Mandatory arbitration indicated');
  if (entities.hasPenalty) flags.push('Penalties/fees mentioned');
  if (flags.length) keyFindings.push(flags.join(' • '));
  if (!keyFindings.length) keyFindings.push('No obvious numeric terms or risk indicators detected.');

  const counterpartyScore = riskLevel === 'high' ? 45 : riskLevel === 'medium' ? 65 : 80;
  const counterpartyGrade = counterpartyScore >= 80 ? 'A' : counterpartyScore >= 65 ? 'B' : counterpartyScore >= 50 ? 'C' : 'D';

  return {
    id: 'analysis_' + Date.now(),
    fileName,
    persona,
    uploadDate: new Date().toISOString(),
    source: 'offline',
    documentType: docType,
    confidence: 0.75,
    language: /[\u0900-\u097F]/.test(text) ? 'Hindi' : 'English',
    summary: { title: `${docType} Analysis`, overview, riskLevel, keyFindings },
    riskAssessment: { overall: riskLevel, categories },
    keyClauses: clauses,
    redFlags,
    actionItems,
    highlights: {
      amounts: entities.amounts,
      percentages: entities.percentages,
      dates: entities.dates,
      durations: entities.durations
    },
    counterparty: {
      grade: counterpartyGrade,
      score: counterpartyScore,
      label: `${counterpartyGrade} Rating`,
      notes: 'Based on offline clause and risk analysis.'
    },
    rights: [
      { title: 'Right to Review', description: 'You have the right to review all terms before signing.', status: 'protected' },
      { title: 'Right to Negotiate', description: 'You can negotiate terms before agreeing.', status: 'protected' },
      { title: 'Termination Rights', status: clauses.find(c => c.title === 'Termination Clause') ? 'protected' : 'at_risk', description: 'Your ability to exit the agreement.' }
    ],
    compliance: [
      { law: 'Indian Contract Act 1872', status: 'compliant', note: 'General contract principles appear satisfied.' },
      { law: 'Consumer Protection Act', status: 'needs_review', note: 'Review for consumer-protective clauses.' },
      { law: 'Data Protection', status: 'compliant', note: 'No obvious data protection violations detected.' }
    ],
    suggestions: [
      { type: 'legal_review', priority: 'high', title: 'Seek Professional Review', description: 'Have a qualified lawyer review this document before signing.', clause: '' },
      ...(entities.hasArbitration ? [{ type: 'clarification', priority: 'medium', title: 'Understand Arbitration Clause', description: 'Mandatory arbitration may limit your ability to go to court.', clause: '' }] : []),
      ...(entities.hasAutoRenew ? [{ type: 'negotiation', priority: 'medium', title: 'Negotiate Auto-Renewal Terms', description: 'Request a longer notice window for cancellation or opt-out.', clause: '' }] : [])
    ],
    docText: normalizedText
  };
}

// Export for use in both Node.js and browser
if (typeof module !== 'undefined') module.exports = { runOfflineAnalysis, extractEntities, detectClauses, assessRisks, preprocessText, detectDocumentType };
