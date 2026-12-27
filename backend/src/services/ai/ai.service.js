const { GoogleGenerativeAI } = require('@google/generative-ai');
const { runOfflineAnalysis } = require('../../../services/analysisEngine');

class AIService {
  constructor() {
    this.primaryProvider = process.env.PRIMARY_AI_PROVIDER || 'gemini'; // 'gemini' | 'openai'
    this.geminiModelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    this.openaiModelName = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    this._geminiModelsCache = { key: null, models: [], expiresAt: 0 };
    this._lastWorkingGeminiModel = null;
    this._geminiModelCooldowns = {};
    this._providerCooldowns = {};
    this._openAIDisabledUntil = 0;
  }

  getGroqApiKey() {
    const key = (process.env.GROQ_API_KEY || '').trim().replace(/^["']|["']$/g, '');
    return key || null;
  }

  getOpenRouterApiKey() {
    const key = (process.env.OPENROUTER_API_KEY || '').trim().replace(/^["']|["']$/g, '');
    return key || null;
  }

  isProviderCoolingDown(name) {
    return Date.now() < (this._providerCooldowns[name] || 0);
  }

  cooldownProvider(name, ms = 10 * 60 * 1000) {
    this._providerCooldowns[name] = Date.now() + ms;
  }

  /**
   * Call Groq (ultra-fast OpenAI-compatible API, huge free tier ~14,400 req/day).
   */
  async callGroq(systemPrompt, userPrompt, expectJson = false) {
    const apiKey = this.getGroqApiKey();
    if (!apiKey) throw new Error('GROQ_API_KEY not configured');

    const models = [
      (process.env.GROQ_MODEL || '').trim(),
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant'
    ].filter(Boolean);
    const uniqueModels = [...new Set(models)];
    let lastErr = null;

    for (const model of uniqueModels) {
      try {
        const payload = {
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: expectJson ? 0.1 : 0.3,
          ...(expectJson ? { response_format: { type: 'json_object' } } : { max_tokens: 750 })
        };

        const response = await this.withTimeout(
          fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(payload)
          }),
          10000,
          `Groq ${model}`
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(`Groq API error (${response.status}): ${errorData?.error?.message || response.statusText}`);
        }
        const data = await response.json();
        const content = data?.choices?.[0]?.message?.content;
        if (content && content.trim()) return content;
        throw new Error(`Empty response from Groq ${model}`);
      } catch (err) {
        lastErr = err;
        console.warn(`Groq model "${model}" failed:`, err.message);
        if (/invalid api key|\b401\b/i.test(err.message || '')) break;
      }
    }
    throw lastErr || new Error('All Groq models failed');
  }

  /**
   * Call OpenRouter free-tier models as an extra always-on backup.
   */
  async callOpenRouter(systemPrompt, userPrompt, expectJson = false) {
    const apiKey = this.getOpenRouterApiKey();
    if (!apiKey) throw new Error('OPENROUTER_API_KEY not configured');

    const models = [
      (process.env.OPENROUTER_MODEL || '').trim(),
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemma-3-27b-it:free',
      'mistralai/mistral-small-3.1-24b-instruct:free'
    ].filter(Boolean);
    const uniqueModels = [...new Set(models)];
    let lastErr = null;

    for (const model of uniqueModels) {
      try {
        const payload = {
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: expectJson ? 0.1 : 0.3,
          ...(expectJson ? {} : { max_tokens: 750 })
        };

        const response = await this.withTimeout(
          fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`,
              'HTTP-Referer': process.env.FRONTEND_URL || 'https://legal-docs-demystifier.vercel.app',
              'X-Title': 'Legal Docs Demystifier'
            },
            body: JSON.stringify(payload)
          }),
          12000,
          `OpenRouter ${model}`
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(`OpenRouter API error (${response.status}): ${errorData?.error?.message || response.statusText}`);
        }
        const data = await response.json();
        const content = data?.choices?.[0]?.message?.content;
        if (content && content.trim()) return content;
        throw new Error(`Empty response from OpenRouter ${model}`);
      } catch (err) {
        lastErr = err;
        console.warn(`OpenRouter model "${model}" failed:`, err.message);
        if (/invalid api key|\b401\b/i.test(err.message || '')) break;
      }
    }
    throw lastErr || new Error('All OpenRouter models failed');
  }

  getGeminiApiKey() {
    const key = (process.env.GEMINI_API_KEY || '').trim().replace(/^["']|["']$/g, '');
    return key || null;
  }

  getOpenAIApiKey() {
    const key = (process.env.OPENAI_API_KEY || '').trim().replace(/^["']|["']$/g, '');
    return key || null;
  }

  getPrimaryProvider() {
    return (process.env.PRIMARY_AI_PROVIDER || this.primaryProvider || 'gemini').toLowerCase().trim();
  }

  getGeminiModelCandidates() {
    const configured = (process.env.GEMINI_MODEL || this.geminiModelName || '').trim();
    const fallbackModels = [
      configured,
      'gemini-3.5-flash',
      'gemini-3.8-flash',
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-flash-latest'
    ];
    return [...new Set(fallbackModels.filter(Boolean))];
  }

  withTimeout(promise, ms, label = 'Request') {
    let timer;
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`));
      }, ms);
      if (typeof timer.unref === 'function') timer.unref();
    });
    return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
  }

  scoreGeminiModel(name) {
    const n = name.toLowerCase();
    // Skip non-chat / specialized / slow thinking models
    if (/(embedding|imagen|veo|tts|audio|live|aqa|bisect|robotics|computer-use|image-generation|deep-research|learnlm|whisper|thinking)/i.test(n)) {
      return -1;
    }
    let score = 0;
    if (n.includes('gemini')) score += 100;
    // Prefer fast stable flash & flash-lite models first (avoid proxy timeouts)
    if (n.includes('flash-lite')) score += 35;
    else if (n.includes('flash')) score += 30;
    else if (n.includes('pro')) score += 5;
    const verMatch = n.match(/gemini-(\d+(?:\.\d+)?)/);
    if (verMatch) score += parseFloat(verMatch[1]) * 5;
    if (n.includes('preview') || n.includes('exp')) score -= 18;
    if (n.includes('latest')) score -= 2;
    return score;
  }

  /**
   * Dynamically discover live Gemini models enabled for the configured API key.
   * Prevents breakages whenever Google retires/renames older model IDs.
   */
  async discoverGeminiModels(apiKey) {
    const now = Date.now();
    if (
      this._geminiModelsCache.key === apiKey &&
      this._geminiModelsCache.models.length > 0 &&
      now < this._geminiModelsCache.expiresAt
    ) {
      return this._geminiModelsCache.models;
    }

    const staticCandidates = this.getGeminiModelCandidates();
    if (typeof fetch !== 'function') return staticCandidates;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
      const res = await this.withTimeout(fetch(url), 6000, 'Gemini ListModels');
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const reason = errBody?.error?.message || res.statusText;
        console.warn(`Gemini ListModels returned HTTP ${res.status}: ${reason}`);
        return staticCandidates;
      }

      const data = await res.json();
      const models = (data.models || [])
        .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => (m.name || '').replace(/^models\//, '').trim())
        .filter(name => name && this.scoreGeminiModel(name) > 0)
        .sort((a, b) => this.scoreGeminiModel(b) - this.scoreGeminiModel(a));

      if (models.length === 0) return staticCandidates;

      const configured = (process.env.GEMINI_MODEL || '').trim();
      const ranked = configured && models.includes(configured)
        ? [configured, ...models.filter(m => m !== configured)]
        : models;

      this._geminiModelsCache = {
        key: apiKey,
        models: ranked,
        expiresAt: now + 60 * 60 * 1000 // cache 1 hour
      };

      console.log(`Discovered ${ranked.length} live Gemini models. Top candidates:`, ranked.slice(0, 5).join(', '));
      return ranked;
    } catch (err) {
      console.warn('Gemini ListModels discovery failed, using fallback list:', err.message);
      return staticCandidates;
    }
  }

  sanitizeAIError(err) {
    const raw = (err && err.message) || String(err || 'Unknown error');
    const msg = raw
      .replace(/\[GoogleGenerativeAI Error\]:\s*Error fetching from https?:\/\/[^\s:]+(?::\d+)?(?:\/[^\s:]*)?:\s*/i, '')
      .replace(/https?:\/\/\S+/g, '[url]')
      .replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED]')
      .replace(/sk-[0-9A-Za-z_-]+/g, '[REDACTED]');

    if (/api[_\s-]?key.*(invalid|not valid|expired|missing)|incorrect api key|\b401\b|UNAUTHENTICATED/i.test(msg)) {
      return 'Invalid or expired API key (update in Render Environment Variables)';
    }
    if (/quota|rate[_\s-]?limit|\b429\b|RESOURCE_EXHAUSTED|insufficient_quota/i.test(msg)) {
      return 'API quota or rate limit exceeded';
    }
    if (/not found|\b404\b|is not supported|deprecated/i.test(msg)) {
      return 'Configured AI model not available';
    }
    if (/\b403\b|PERMISSION_DENIED|blocked|restricted/i.test(msg)) {
      return `Access denied (403): ${msg.slice(0, 140)}`;
    }
    if (/timeout|ETIMEDOUT|ECONNRESET|fetch failed/i.test(msg)) {
      return 'Network timeout contacting AI provider';
    }
    if (/response_format/i.test(msg)) {
      return 'AI response format error';
    }
    return msg.trim().slice(0, 180) || 'Unknown error';
  }

  getGeminiModel(systemInstruction = '', modelName = null, temperature = 0.2, { maxOutputTokens = null, disableThinking = false } = {}) {
    const apiKey = this.getGeminiApiKey();
    if (!apiKey) return null;
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const generationConfig = { temperature };
      if (maxOutputTokens) {
        generationConfig.maxOutputTokens = maxOutputTokens;
      }
      if (disableThinking) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }
      return genAI.getGenerativeModel({
        model: modelName || this.getGeminiModelCandidates()[0],
        ...(systemInstruction ? { systemInstruction } : {}),
        generationConfig
      });
    } catch (err) {
      console.error('Error initializing Gemini model:', err.message);
      return null;
    }
  }

  /**
   * Call Gemini with automatic live model discovery, last-working-model cache,
   * and optional fast non-thinking config for snappy chat responses.
   */
  async callGemini(systemPrompt, userPrompt, { temperature = 0.2, maxOutputTokens = null, disableThinking = false } = {}) {
    const apiKey = this.getGeminiApiKey();
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY not configured');
    }

    const discovered = await this.discoverGeminiModels(apiKey);
    const now = Date.now();
    // Filter out models currently in quota cooldown so requests hit a healthy bucket immediately
    const healthy = discovered.filter(m => now >= (this._geminiModelCooldowns[m] || 0));
    const pool = healthy.length > 0 ? healthy : discovered;
    const ordered = this._lastWorkingGeminiModel && pool.includes(this._lastWorkingGeminiModel)
      ? [this._lastWorkingGeminiModel, ...pool.filter(m => m !== this._lastWorkingGeminiModel)]
      : pool;
    const candidates = ordered.slice(0, 6);
    let lastErr = null;

    for (const modelName of candidates) {
      try {
        const model = this.getGeminiModel(systemPrompt, modelName, temperature, { maxOutputTokens, disableThinking });
        if (!model) continue;
        const result = await this.withTimeout(
          model.generateContent(userPrompt),
          12000,
          `Gemini ${modelName}`
        );
        const text = result?.response?.text?.();
        if (text && text.trim().length > 0) {
          this._lastWorkingGeminiModel = modelName;
          return text;
        }
        throw new Error(`Empty response from ${modelName}`);
      } catch (err) {
        const msg = err?.message || '';
        // Retry once without thinkingConfig or systemInstruction if the model rejects them
        if (/thinking|Developer instruction is not enabled|system[_ ]?instruction|Unknown name/i.test(msg)) {
          try {
            const retrySys = /Developer instruction is not enabled|system[_ ]?instruction/i.test(msg) ? '' : systemPrompt;
            const retryInput = retrySys ? userPrompt : (systemPrompt ? `${systemPrompt}\n\n${userPrompt}` : userPrompt);
            const fallbackModel = this.getGeminiModel(retrySys, modelName, temperature, { maxOutputTokens, disableThinking: false });
            const retryRes = await this.withTimeout(
              fallbackModel.generateContent(retryInput),
              12000,
              `Gemini ${modelName}`
            );
            const retryText = retryRes?.response?.text?.();
            if (retryText && retryText.trim().length > 0) {
              this._lastWorkingGeminiModel = modelName;
              return retryText;
            }
          } catch (retryErr) {
            err = retryErr;
          }
        }
        lastErr = err;
        const errMsg = err?.message || '';
        console.warn(`Gemini model "${modelName}" failed:`, errMsg);
        // Put exhausted/missing models on cooldown so future turns skip them instantly
        if (/quota|rate[_\s-]?limit|\b429\b|RESOURCE_EXHAUSTED/i.test(errMsg)) {
          this._geminiModelCooldowns[modelName] = Date.now() + 15 * 60 * 1000;
          if (this._lastWorkingGeminiModel === modelName) this._lastWorkingGeminiModel = null;
        } else if (/not found|\b404\b/i.test(errMsg)) {
          this._geminiModelCooldowns[modelName] = Date.now() + 60 * 60 * 1000;
          if (this._lastWorkingGeminiModel === modelName) this._lastWorkingGeminiModel = null;
        }
        if (/api[_\s-]?key.*(invalid|not valid|expired)|has been suspended|PERMISSION_DENIED|\b401\b|\b403\b|UNAUTHENTICATED/i.test(errMsg)) {
          break;
        }
      }
    }

    throw lastErr || new Error('All Gemini models failed');
  }

  /**
   * Helper to call OpenAI API using native fetch.
   * NOTE: Only set response_format json_object when expectJson is true —
   * OpenAI rejects requests with HTTP 400 if json_object is set without the word "json" in messages.
   */
  async callOpenAI(systemPrompt, userPrompt, expectJson = true) {
    const apiKey = this.getOpenAIApiKey();
    if (!apiKey) throw new Error('OPENAI_API_KEY not configured');

    const modelName = (process.env.OPENAI_MODEL || this.openaiModelName || 'gpt-4o-mini').trim();
    const payload = {
      model: modelName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: expectJson ? 0.1 : 0.3
    };

    if (expectJson) {
      payload.response_format = { type: 'json_object' };
    }

    const response = await this.withTimeout(
      fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(payload)
      }),
      8000,
      'OpenAI'
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`OpenAI API error (${response.status}): ${errorData?.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content || content.trim().length === 0) {
      throw new Error('Empty response from OpenAI');
    }
    return content;
  }

  /**
   * Extract the most relevant lines from document text for citations and offline fallback answers.
   */
  extractRelevantSnippets(question, text, maxChars = 600) {
    if (!text || !text.trim()) return 'Information Not Found In Document';

    const stopWords = new Set([
      'what', 'when', 'where', 'which', 'who', 'whom', 'whose', 'why', 'how',
      'are', 'is', 'was', 'were', 'the', 'and', 'for', 'with', 'that', 'this',
      'from', 'have', 'has', 'had', 'not', 'but', 'can', 'will', 'would',
      'should', 'could', 'about', 'into', 'your', 'our', 'their', 'give', 'tell', 'show'
    ]);

    const keywords = (question || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.has(w));

    const segments = text
      .split(/\n+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    if (keywords.length === 0 || segments.length <= 3) {
      return text.slice(0, maxChars) + (text.length > maxChars ? '...' : '');
    }

    const scored = segments.map((seg, idx) => {
      const lower = seg.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (lower.includes(kw)) score += 2;
      }
      return { seg, idx, score };
    });

    const matches = scored
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score || a.idx - b.idx)
      .slice(0, 6);

    if (matches.length === 0) {
      return text.slice(0, maxChars) + (text.length > maxChars ? '...' : '');
    }

    const selected = new Set();
    for (const m of matches) {
      selected.add(m.idx);
      if (m.seg.length < 40 && m.idx + 1 < segments.length) {
        selected.add(m.idx + 1);
      }
    }

    const combined = [...selected]
      .sort((a, b) => a - b)
      .map(i => segments[i])
      .join('\n');
    return combined.slice(0, maxChars) + (combined.length > maxChars ? '...' : '');
  }

  /**
   * Main analysis execution. Tries primary provider, falls back to secondary, then to offline.
   */
  async analyzeDocument(retrievedChunksText, persona = 'default', fileName = 'document', jobDescription = '') {
    const personaInstructions = {
      student: 'Explain concepts simply as if to a university student. Define legal terms, provide educational context, and make it easy to understand.',
      business: 'Focus on business implications, financial impacts, and operational considerations for an entrepreneur or business owner.',
      lawyer: 'Provide technical legal analysis with references to relevant legal principles, potential precedents, and professional considerations.',
      senior: 'Use very clear, patient language. Focus on protecting rights, identifying potential pitfalls, and ensuring the person is not taken advantage of.',
      default: 'Provide a clear, balanced analysis suitable for a general audience.'
    };

    const personaGuide = personaInstructions[persona] || personaInstructions.default;

    const systemPrompt = `You are an expert document analyst specializing in both legal/business contracts and professional resume screening.
Analyze the provided document segments and return a comprehensive, highly detailed analysis in JSON format.

Strict Rules for Analysis:
1. Analyze ONLY the provided document content. Do not make assumptions or project outside of it.
2. NEVER invent clauses, experience, credentials, or facts.
3. NEVER assume missing information.
4. If a piece of information or clause is not present in the document segments, return "Information Not Found In Document" instead of generating assumptions.
5. Quote supporting text from the document for your findings.
6. Explain all findings in simple language.
7. Assign risk levels: Low, Medium, High.
8. For every risk detected (for contracts/agreements):
   - Quote the clause.
   - Explain the risk.
   - Explain the consequences.
   - Assign severity (low, medium, high).
9. Dynamic Classification: Detect if the uploaded document is a Resume/CV or an Agreement/Contract.
   - If it is a Resume/CV:
     - Compare candidate's experience, education, and keywords against the target Job Description (if provided). If no Job Description is provided, score it against top industry standards.
     - Calculate an ATS compatibility score from 0 to 100.
     - Extract technical and soft skills into "extractedSkills".
     - Provide granular "resumeFeedback" with constructive issues and concrete suggestions for changes/improvements.
     - Extract name, email, phone, and website/LinkedIn links into "contactInfo".
   - If it is a Legal or Business Document:
     - Extract key clauses, financial obligations, important dates, and missing clauses.
     - Formulate a chronological day-to-day checkable task list of "actionItems".
     - Expose tricky, hidden, or non-standard provisions as "hiddenCaveats" (e.g. autodebits, hidden interest, termination penalties).
10. Make "executiveSummary" concise, crisp, and scannable (120-180 words max): start with a 1-2 sentence takeaway followed by 3-5 short bullet points using "- **Label:** brief fact". Make "plainLanguageSummary" structured as 3-5 short Q&A sections separated by blank lines (e.g., "**Who is this for?** ...\n\n**What matters most?** ...\n\n**What should you check?** ..."), avoiding long dense walls of text.
11. Fill fields that are completely irrelevant to the document type with appropriate null, empty arrays [], or empty objects {} (e.g., if it is a resume, return empty array for financialObligations; if it is a contract, return null for atsScore).`;

    const userPrompt = `DOCUMENT (filename: ${fileName}):
"""
${retrievedChunksText}
"""

TARGET JOB DESCRIPTION (Use only if relevant/provided):
"""
${jobDescription}
"""

PERSONA TARGET: ${personaGuide}

Return ONLY valid JSON in this exact structure (do not wrap in markdown \`\`\`json block, return pure JSON):
{
  "documentType": "Resume | Lease Agreement | Terms of Service | etc.",
  "language": "English|Hindi",
  "confidenceScore": 0.95,
  "riskLevel": "low|medium|high",
  "executiveSummary": "Concise 1-2 sentence takeaway followed by 3-5 short bullet points (- **Label:** brief fact)",
  "plainLanguageSummary": "3-5 short Q&A sections separated by blank lines (e.g. **Who is this for?** ...\\n\\n**What matters most?** ...)",
  "importantClauses": [
    { "title": "Clause Title", "excerpt": "quoted text", "importance": "high|medium|low", "explanation": "explanation" }
  ],
  "redFlags": [
    { "title": "Flag Name", "excerpt": "quoted text", "severity": "high|medium|low", "risk": "risk details", "consequences": "consequences if signed" }
  ],
  "financialObligations": [
    { "description": "Payment / penalty detail", "amount": "INR 50,000 / Information Not Found In Document", "terms": "payment terms text" }
  ],
  "importantDates": [
    { "description": "Due date / notice period", "date": "date string / Information Not Found In Document", "significance": "why it is important" }
  ],
  "missingClauses": [
    { "clause": "Clause Name", "explanation": "Why it is missing and why it should be there" }
  ],
  "recommendations": [
    { "action": "Actionable item", "rationale": "Why this action should be taken" }
  ],
  "atsScore": 85,
  "extractedSkills": ["Skill1", "Skill2"],
  "resumeFeedback": [
    { "category": "Formatting|Skills Match|Content Impact", "issue": "flaw details", "suggestion": "how to improve" }
  ],
  "contactInfo": { "name": "Full Name", "email": "Email Address", "phone": "Phone Number", "links": "URLs" },
  "actionItems": ["Task item 1", "Task item 2"],
  "hiddenCaveats": ["Tricky caveat 1", "Tricky caveat 2"]
}`;

    const primary = this.getPrimaryProvider();
    const baseOrder = ['groq', 'gemini', 'openrouter', 'openai'];
    const providers = [primary, ...baseOrder.filter(p => p !== primary)];

    for (const provider of providers) {
      if (provider === 'groq' && this.getGroqApiKey() && !this.isProviderCoolingDown('groq')) {
        try {
          console.log('Sending analysis request to Groq...');
          const responseText = await this.callGroq(systemPrompt, userPrompt, true);
          return this.cleanAndParseJSON(responseText);
        } catch (err) {
          if (/\b429\b|rate[_\s-]?limit|quota/i.test(err.message || '')) this.cooldownProvider('groq', 5 * 60 * 1000);
          console.warn('Groq analysis failed. Trying next provider...', err.message);
        }
      } else if (provider === 'gemini' && this.getGeminiApiKey()) {
        try {
          console.log('Sending analysis request to Gemini...');
          const responseText = await this.callGemini(systemPrompt, userPrompt, { temperature: 0.1 });
          return this.cleanAndParseJSON(responseText);
        } catch (err) {
          console.warn('Gemini analysis failed. Trying next provider...', err.message);
        }
      } else if (provider === 'openrouter' && this.getOpenRouterApiKey() && !this.isProviderCoolingDown('openrouter')) {
        try {
          console.log('Sending analysis request to OpenRouter...');
          const responseText = await this.callOpenRouter(systemPrompt, userPrompt, true);
          return this.cleanAndParseJSON(responseText);
        } catch (err) {
          if (/\b429\b|rate[_\s-]?limit|quota/i.test(err.message || '')) this.cooldownProvider('openrouter', 5 * 60 * 1000);
          console.warn('OpenRouter analysis failed. Trying next provider...', err.message);
        }
      } else if (provider === 'openai' && this.getOpenAIApiKey() && Date.now() >= this._openAIDisabledUntil) {
        try {
          console.log('Sending analysis request to OpenAI...');
          const responseText = await this.callOpenAI(systemPrompt, userPrompt, true);
          return this.cleanAndParseJSON(responseText);
        } catch (err) {
          if (/insufficient_quota|\b429\b/i.test(err.message || '')) {
            this._openAIDisabledUntil = Date.now() + 10 * 60 * 1000;
          }
          console.warn('OpenAI analysis failed. Trying next provider...', err.message);
        }
      }
    }

    // Offline Local Engine Fallback
    console.log('Using Offline Local Fallback Engine...');
    const result = runOfflineAnalysis(retrievedChunksText, persona, fileName);
    // Flatten result to match output structure
    return {
      documentType: result.documentType,
      language: result.language,
      confidenceScore: result.confidence,
      riskLevel: result.summary.riskLevel,
      executiveSummary: result.summary.title + ': ' + result.summary.overview,
      plainLanguageSummary: result.summary.keyFindings.join('\n'),
      importantClauses: result.keyClauses.map(c => ({ title: c.title, excerpt: c.text, importance: c.importance, explanation: c.explanation })),
      redFlags: result.redFlags.map(rf => ({ title: rf.title, excerpt: 'Information Not Found In Document', severity: rf.severity, risk: rf.description, consequences: 'Information Not Found In Document' })),
      financialObligations: result.highlights.amounts.map(a => ({ description: 'Monetary figure found', amount: a, terms: 'Refer to original text' })),
      importantDates: result.highlights.dates.map(d => ({ description: 'Date mentioned', date: d, significance: 'Key schedule marker' })),
      missingClauses: [{ clause: 'Force Majeure', explanation: 'Not detected in rule-based offline search' }],
      recommendations: result.actionItems.map(act => ({ action: act, rationale: 'Recommended offline task' })),
      atsScore: null,
      extractedSkills: [],
      resumeFeedback: [],
      contactInfo: {},
      actionItems: result.actionItems.map(act => `Todo: ${act}`) || [],
      hiddenCaveats: []
    };
  }

  /**
   * Conversational QA with document context
   */
  async chatAboutDocument(question, fullDocumentText, conversationHistory = [], fileName = 'uploaded document') {
    const historyText = conversationHistory
      .slice(-4)
      .map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${String(h.content || '').slice(0, 500)}`)
      .join('\n');

    const safeDocumentText = (fullDocumentText || '').slice(0, 14000);

    const systemPrompt = `You are an expert document analyst and conversational AI assistant (comparable to top-tier assistants like Claude and ChatGPT) helping the user analyze "${fileName}".

Strict Accuracy & Grounding Rules:
1. Base EVERY document-specific fact (names, dates, salaries, CGPA, skills, projects, experience, penalties, clauses) strictly on the provided DOCUMENT TEXT. NEVER invent or assume missing facts.
2. Quote exact values, phrases, or clause terms when helpful (e.g., exact numbers, dates, percentages).
3. If a requested fact is NOT in the document, clearly state: "Not mentioned in the uploaded document."
4. When giving advice, weakness analysis, skill improvement plans, or legal recommendations:
   - Clearly separate **What's in your document** (evidence) from **Recommended improvements** (general industry standards).
   - Prioritize the highest-impact, concrete, immediately actionable steps (with clear timelines or specific examples).
5. Answer in the same language the user asks in (English, Hindi, or Hinglish).

Formatting Style (clean, scannable, executive-grade):
- Start with a concise 1–2 sentence **direct takeaway**.
- Use clean section headings like \`### Section Title\` (do NOT wrap headings in bold asterisks like \`#### **Title**\`).
- Use **bold lead-in labels** for bullet points (\`- **Label:** concise explanation\`).
- Use a compact Markdown table when comparing strengths vs. gaps, clauses vs. risks, or action plans.
- Keep paragraphs short (2–3 sentences max) and avoid cluttered filler.`;

    const userPrompt = `DOCUMENT (${fileName}):
"""
${safeDocumentText || 'No document text found.'}
"""

${historyText ? `CONVERSATION HISTORY:\n${historyText}\n` : ''}
USER QUESTION: ${question}

Provide a clear, factually accurate, and directly helpful answer.`;

    const primary = this.getPrimaryProvider();
    const baseOrder = ['groq', 'gemini', 'openrouter', 'openai'];
    const providers = [primary, ...baseOrder.filter(p => p !== primary)];

    const errors = [];

    for (const provider of providers) {
      if (provider === 'groq' && this.getGroqApiKey()) {
        if (this.isProviderCoolingDown('groq')) continue;
        try {
          return await this.callGroq(systemPrompt, userPrompt, false);
        } catch (err) {
          if (/\b429\b|rate[_\s-]?limit|quota/i.test(err.message || '')) this.cooldownProvider('groq', 5 * 60 * 1000);
          errors.push(`Groq: ${this.sanitizeAIError(err)}`);
          console.warn('Groq Chat failed, trying next provider...', err.message);
        }
      } else if (provider === 'gemini' && this.getGeminiApiKey()) {
        try {
          return await this.callGemini(systemPrompt, userPrompt, {
            temperature: 0.3,
            maxOutputTokens: 750,
            disableThinking: true
          });
        } catch (err) {
          const reason = this.sanitizeAIError(err);
          errors.push(`Gemini: ${reason}`);
          console.warn('Gemini Chat failed, trying next provider...', err.message);
        }
      } else if (provider === 'openrouter' && this.getOpenRouterApiKey()) {
        if (this.isProviderCoolingDown('openrouter')) continue;
        try {
          return await this.callOpenRouter(systemPrompt, userPrompt, false);
        } catch (err) {
          if (/\b429\b|rate[_\s-]?limit|quota/i.test(err.message || '')) this.cooldownProvider('openrouter', 5 * 60 * 1000);
          errors.push(`OpenRouter: ${this.sanitizeAIError(err)}`);
          console.warn('OpenRouter Chat failed, trying next provider...', err.message);
        }
      } else if (provider === 'openai' && this.getOpenAIApiKey()) {
        if (Date.now() < this._openAIDisabledUntil) {
          errors.push('OpenAI: Quota cooldown (skipped for speed)');
          continue;
        }
        try {
          // expectJson = false is critical so OpenAI accepts natural chat responses
          return await this.callOpenAI(systemPrompt, userPrompt, false);
        } catch (err) {
          if (/insufficient_quota|\b429\b/i.test(err.message || '')) {
            this._openAIDisabledUntil = Date.now() + 10 * 60 * 1000;
          }
          const reason = this.sanitizeAIError(err);
          errors.push(`OpenAI: ${reason}`);
          console.warn('OpenAI Chat failed, trying next provider...', err.message);
        }
      }
    }

    // Fallback when no AI provider is available or both failed
    const relevantText = this.extractRelevantSnippets(question, fullDocumentText, 500);
    const reasonText = errors.length > 0 ? ` (${errors.join(' | ')})` : '';
    return `[OFFLINE ANSWER] Live AI response is temporarily unavailable${reasonText}.\n\nMost relevant excerpt from your document:\n${relevantText}`;
  }

  /**
   * Translate text into English/Hindi using Gemini
   */
  async translateAnalysis(analysisObject, targetLanguage = 'hi') {
    const targetLangName = targetLanguage === 'hi' ? 'Hindi' : 'English';
    const systemPrompt = `You are a professional legal translator. Translate the JSON analysis document into standard ${targetLangName}. Keep all JSON key names exactly the same, only translating the string values. Do not translate terms like names of parties if it makes them unrecognizable, but translate the legal explanations, summaries, and action steps.`;
    const userPrompt = `JSON to translate:\n${JSON.stringify(analysisObject, null, 2)}`;

    if (process.env.GEMINI_API_KEY) {
      try {
        const responseText = await this.callGemini(systemPrompt, userPrompt, { temperature: 0.1 });
        return this.cleanAndParseJSON(responseText);
      } catch (err) {
        console.warn('Gemini Translation failed, attempting OpenAI...', err.message);
      }
    }

    if (process.env.OPENAI_API_KEY) {
      try {
        const responseText = await this.callOpenAI(systemPrompt, userPrompt, true);
        return this.cleanAndParseJSON(responseText);
      } catch (err) {
        console.warn('OpenAI Translation failed...', err.message);
      }
    }

    // Simple offline stub
    return {
      ...analysisObject,
      translated: true,
      note: `Translation to ${targetLangName} is not available offline.`
    };
  }

  /**
   * Simulate a what-if scenario by comparing modifications
   */
  async whatIfAnalysis(retrievedContext, modifications) {
    const modsText = modifications.map(m => `- ${m.field}: "${m.original}" → "${m.modified}"`).join('\n');

    const systemPrompt = `You are a legal risk analyst. Compare the risk implications of these contract modifications.`;
    
    const userPrompt = `ORIGINAL DOCUMENT (excerpt):
"""
${retrievedContext}
"""

PROPOSED MODIFICATIONS:
${modsText}

Return ONLY valid JSON (no markdown):
{
  "summary": "Brief overall impact summary",
  "riskChange": "increased|decreased|unchanged",
  "overallBefore": "low|medium|high",
  "overallAfter": "low|medium|high",
  "categories": [
    {
      "name": "Category",
      "scoreBefore": 5,
      "scoreAfter": 7,
      "change": "increased|decreased|unchanged",
      "impact": "Explanation of the change"
    }
  ],
  "implications": ["Implication 1", "Implication 2"],
  "recommendation": "Accept|Negotiate|Reject",
  "reasoning": "Why this recommendation"
}`;

    if (process.env.GEMINI_API_KEY) {
      try {
        const responseText = await this.callGemini(systemPrompt, userPrompt, { temperature: 0.2 });
        return this.cleanAndParseJSON(responseText);
      } catch (err) {
        console.warn('Gemini What-If failed, trying OpenAI...', err.message);
      }
    }

    if (process.env.OPENAI_API_KEY) {
      try {
        const responseText = await this.callOpenAI(systemPrompt, userPrompt, true);
        return this.cleanAndParseJSON(responseText);
      } catch (err) {
        console.warn('OpenAI What-If failed, using offline fallback...', err.message);
      }
    }

    // Offline simulation fallback
    const riskBefore = 'medium';
    const riskAfter = modifications.some(m => /(penalty|interest|late|indemnity)/i.test(m.field) && parseFloat(m.modified) > parseFloat(m.original)) ? 'high' : 'medium';
    const riskChange = riskAfter === 'high' ? 'increased' : 'unchanged';
    
    return {
      summary: `Based on ${modifications.length} modification(s), overall risk has ${riskChange}.`,
      riskChange,
      overallBefore: riskBefore,
      overallAfter: riskAfter,
      categories: [
        { name: 'Financial Risk', scoreBefore: 5, scoreAfter: riskAfter === 'high' ? 8 : 5, change: riskChange, impact: 'Modified payment or penalty parameters.' }
      ],
      implications: modifications.map(m => `Changing "${m.field}" from "${m.original}" to "${m.modified}" may alter legal exposure.`),
      recommendation: riskAfter === 'high' ? 'Negotiate' : 'Accept',
      reasoning: 'Offline rule estimate based on parameter changes.'
    };
  }

  /**
   * Helper to strip markdown and parse JSON safely
   */
  cleanAndParseJSON(text) {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return JSON.parse(text);
    } catch (e) {
      console.error('Failed to parse AI JSON response, raw text was:', text);
      throw new Error('AI returned an invalid JSON response structure.');
    }
  }
}

module.exports = new AIService();
