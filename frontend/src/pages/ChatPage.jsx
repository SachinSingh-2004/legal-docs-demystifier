import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { Send, FileText, ArrowLeft, MessageSquare, Bookmark, Compass, Sparkles, Copy, Check, Paperclip, Mic, MicOff, X, Volume2, Square } from 'lucide-react';
import toast from '../utils/toast';
import MarkdownMessage from '../components/MarkdownMessage';

const ChatPage = () => {
  const { documentId } = useParams();
  const [copiedId, setCopiedId] = useState(null);
  const [speakingId, setSpeakingId] = useState(null);

  const handleCopy = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error('Could not copy text');
    }
  };

  const handleSpeak = (text, id) => {
    if (!('speechSynthesis' in window)) {
      toast.error('Read aloud is not supported in this browser.');
      return;
    }
    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const plain = String(text || '').replace(/[#*`_>~|]/g, ' ').replace(/\s+/g, ' ').trim();
      const utterance = new SpeechSynthesisUtterance(plain);
      utterance.lang = /[\u0900-\u097F]/.test(plain) ? 'hi-IN' : 'en-IN';
      utterance.rate = 1.02;
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingId(null);
      toast.error('Could not play audio.');
    }
  };

  const [document, setDocument] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [attachedFile, setAttachedFile] = useState(null);
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState('en-IN');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const maxBytes = 10 * 1024 * 1024;
    const allowed = ['pdf', 'docx', 'doc', 'txt', 'md', 'png', 'jpg', 'jpeg'];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!allowed.includes(ext)) {
      toast.error(`Unsupported file type (.${ext}). Use PDF, DOCX, TXT, or images.`);
      e.target.value = '';
      return;
    }
    if (file.size > maxBytes) {
      toast.error('File is too large. Max allowed size is 10MB.');
      e.target.value = '';
      return;
    }
    setAttachedFile(file);
    toast.success(`Attached: ${file.name}`);
  };

  const clearAttachment = () => {
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (listening && recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      setListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = voiceLang;
      recognition.interimResults = true;
      recognition.continuous = false;

      const baseText = input.trim() ? `${input.trim()} ` : '';

      recognition.onstart = () => {
        setListening(true);
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(baseText + transcript);
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed') {
          toast.error('Microphone permission denied. Please allow mic access in your browser.');
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          toast.error(`Voice input error: ${event.error}`);
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setListening(false);
      toast.error('Could not start microphone.');
    }
  };

  const getSampleQuestions = () => {
    const dt = (document?.documentType || '').toLowerCase();
    if (dt.includes('biodata')) {
      return [
        "Summarize all key details from this biodata",
        "Are any important details missing?",
        "Check education, career & contact details",
        "Write a polite short introduction message"
      ];
    }
    if (dt.includes('resume') || dt.includes('cv')) {
      return [
        "What are my strengths & weak areas?",
        "What missing skills should I improve?",
        "How can I make this resume stronger?",
        "Write a concise professional bio"
      ];
    }
    if (dt.includes('medical') || dt.includes('health')) {
      return [
        "Explain the key findings in simple words",
        "Which values should I ask my doctor about?",
        "Summarize dates, tests & doctor notes",
        "Are there any follow-up actions mentioned?"
      ];
    }
    return [
      "Summarize the key points of this document",
      "Are there any risks, penalties, or deadlines?",
      "What important details might be missing?",
      "What should I double-check before proceeding?"
    ];
  };
  const sampleQuestions = getSampleQuestions();

  const fetchChatHistory = async () => {
    try {
      setLoading(true);
      // Fetch document details first
      const docRes = await apiFetch(`/api/analyze/history`);
      const docData = await docRes.json();
      if (docRes.ok) {
        const doc = (docData.documents || []).find(d => d._id === documentId);
        setDocument(doc);
      }

      // Fetch message history
      const chatRes = await apiFetch(`/api/chat/${documentId}`);
      const chatData = await chatRes.json();
      if (chatRes.ok) {
        setMessages(chatData.chatSession?.messages || []);
      }
    } catch (err) {
      toast.error('Failed to load chat details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChatHistory();
  }, [documentId]);

  // Scroll to bottom on message updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSendMessage = async (textToSend) => {
    const rawQuery = textToSend !== undefined ? textToSend : input;
    const currentFile = textToSend !== undefined ? null : attachedFile;
    const query = rawQuery.trim() || (currentFile ? `Analyze and compare the attached file "${currentFile.name}" with this document.` : '');

    if (!query && !currentFile) return;

    if (listening && recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      setListening(false);
    }

    if (textToSend === undefined) {
      setInput('');
      clearAttachment();
    }
    setSending(true);

    const tempUserMsg = {
      _id: `temp_u_${Date.now()}`,
      role: 'user',
      content: query,
      attachmentName: currentFile ? currentFile.name : null,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      let fetchOpts;
      if (currentFile) {
        const formData = new FormData();
        formData.append('question', query);
        formData.append('attachment', currentFile);
        fetchOpts = { method: 'POST', body: formData, timeoutMs: 45000 };
      } else {
        fetchOpts = { method: 'POST', body: JSON.stringify({ question: query }), timeoutMs: 40000 };
      }

      const res = await apiFetch(`/api/chat/${documentId}`, fetchOpts);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate response');

      setMessages(data.chatSession.messages);
    } catch (err) {
      toast.error(err.message);
      setMessages(prev => prev.filter(m => m._id !== tempUserMsg._id));
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (loading) {
    return (
      <div className="container py-12 flex flex-col items-center justify-center min-h-[400px]">
        <div className="spinner mb-4"></div>
        <p className="font-semibold text-sm animate-pulse">Initializing semantic search node...</p>
      </div>
    );
  }

  return (
    <div className="container py-6 max-w-4xl flex flex-col h-[calc(100vh-64px)] justify-between">
      {/* Header */}
      <div className="flex justify-between items-center pb-4 border-b border-[var(--border)]">
        <div>
          <Link to="/dashboard" className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--primary)] font-semibold transition mb-1">
            <ArrowLeft size={12} /> Back
          </Link>
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-teal-600" />
            <h3 className="font-display font-bold text-sm text-[var(--text-primary)] truncate max-w-md">
              {document ? document.fileName : 'Document QA'}
            </h3>
          </div>
        </div>
        <span className="text-[10px] font-bold text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-900/40 border border-teal-200 dark:border-teal-800/60 px-2.5 py-1 rounded-full uppercase tracking-wider">
          AI Document Chat
        </span>
      </div>

      {/* Chat Messages */}
      <div className="chat-container flex-1 bg-[var(--surface-2)] my-4 rounded-xl border border-[var(--border)] overflow-hidden flex flex-col">
        {messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="feature-icon-wrap fi-blue text-white animate-float mb-4">
              <MessageSquare size={22} />
            </div>
            <h4 className="font-bold text-base text-[var(--text-primary)]">Ask Your Document</h4>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mt-1.5 mb-6 leading-relaxed">
              Ask queries about specific sections, liabilities, auto-renewals, or dates. The AI answers using retrieved document segments.
            </p>

            <div className="w-full max-w-md">
              <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider text-left mb-2 flex items-center gap-1">
                <Compass size={12} /> Suggested Questions:
              </p>
              <div className="grid-2 gap-2 text-left">
                {sampleQuestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => handleSendMessage(q)}
                    className="p-3 bg-[var(--surface)] text-[11px] hover:border-teal-300 hover:bg-teal-50/50 text-[var(--text-secondary)] font-semibold rounded-lg border border-[var(--border)] transition"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="chat-messages">
            {messages.map((msg, i) => {
              const isUser = msg.role === 'user';
              const msgId = msg._id || i;
              const isOffline = !isUser && typeof msg.content === 'string' && msg.content.startsWith('[OFFLINE ANSWER]');
              const cleanContent = isOffline ? msg.content.replace(/^\[OFFLINE ANSWER\]\s*/i, '') : msg.content;

              if (isUser) {
                return (
                  <div
                    key={msgId}
                    className="self-end max-w-[82%] px-4 py-3 rounded-2xl rounded-br-sm bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-600 text-white shadow-sm text-[13.5px] leading-relaxed"
                  >
                    {msg.attachmentName && (
                      <div className="mb-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/15 border border-white/25 text-[11px] font-semibold">
                        <Paperclip size={11} />
                        <span className="truncate max-w-[200px]">{msg.attachmentName}</span>
                      </div>
                    )}
                    <p className="whitespace-pre-wrap font-medium">{msg.content}</p>
                  </div>
                );
              }

              return (
                <div key={msgId} className="self-start w-full max-w-[92%] flex items-start gap-3">
                  <div className="shrink-0 w-8 h-8 mt-1 rounded-xl bg-brand-mesh text-white flex items-center justify-center shadow-sm">
                    <Sparkles size={15} />
                  </div>
                  <div className="flex-1 min-w-0 bg-[var(--surface)] border border-[var(--border)] rounded-2xl rounded-tl-sm p-4 sm:p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-[var(--border)]">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                        Demystifier AI
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSpeak(cleanContent, msgId)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-teal-700 hover:bg-teal-50 dark:text-slate-400 dark:hover:text-teal-200 dark:hover:bg-slate-800 transition bg-transparent cursor-pointer"
                          title={speakingId === msgId ? 'Stop reading' : 'Read aloud'}
                        >
                          {speakingId === msgId ? (
                            <>
                              <Square size={11} className="text-rose-600 fill-rose-600" />
                              <span className="text-rose-600">Stop</span>
                            </>
                          ) : (
                            <>
                              <Volume2 size={12} />
                              <span className="hidden sm:inline">Listen</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(cleanContent, msgId)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-teal-700 hover:bg-teal-50 dark:text-slate-400 dark:hover:text-teal-200 dark:hover:bg-slate-800 transition bg-transparent cursor-pointer"
                          title="Copy answer"
                        >
                          {copiedId === msgId ? (
                            <>
                              <Check size={12} className="text-emerald-600" />
                              <span className="text-emerald-600">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span className="hidden sm:inline">Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {isOffline && (
                      <div className="mb-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-800/60 text-[10px] font-bold uppercase tracking-wide">
                        Offline Fallback • Check AI API Keys on Render
                      </div>
                    )}

                    {isOffline ? (
                      <p className="whitespace-pre-wrap text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
                        {cleanContent}
                      </p>
                    ) : (
                      <MarkdownMessage content={cleanContent} />
                    )}

                    {/* Citations Excerpt */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[var(--border)]">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2 flex items-center gap-1">
                          <Bookmark size={10} /> Source Excerpt
                        </p>
                        <div className="space-y-2">
                          {msg.citations.map((cit, idx) => (
                            <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-lg border-l-2 border-teal-500 text-[11px]">
                              <p className="font-bold text-slate-600 dark:text-slate-300">Page {cit.pageNumber || 'N/A'}</p>
                              <p className="italic text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">"{cit.text}"</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            
            {sending && (
              <div className="chat-bubble assistant flex items-center gap-2">
                <span className="spinner w-4 h-4 border-2 border-t-teal-500"></span>
                <span className="text-xs text-[var(--text-muted)] font-medium">Generating AI answer...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Attached File / Listening Status Bar */}
        {(attachedFile || listening) && (
          <div className="px-4 pt-2.5 pb-1 bg-[var(--surface)] border-t border-[var(--border)] flex flex-wrap items-center gap-2">
            {attachedFile && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-900 border border-teal-200 dark:bg-teal-900/40 dark:text-teal-200 dark:border-teal-800/60 text-xs font-semibold">
                <Paperclip size={12} />
                <span className="truncate max-w-[220px]">{attachedFile.name}</span>
                <button
                  type="button"
                  onClick={clearAttachment}
                  className="hover:text-rose-600 bg-transparent cursor-pointer"
                  aria-label="Remove attachment"
                >
                  <X size={13} />
                </button>
              </div>
            )}
            {listening && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-900/30 dark:text-rose-200 dark:border-rose-800/60 text-xs font-semibold animate-pulse">
                <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                <span>Listening ({voiceLang === 'hi-IN' ? 'Hindi' : 'English'})... speak now</span>
              </div>
            )}
          </div>
        )}

        {/* Input Area */}
        <div className="chat-input-area items-center">
          {/* Hidden file picker */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.doc,.txt,.md,.png,.jpg,.jpeg"
            className="hidden"
            onChange={handleFileSelect}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-secondary btn-icon shrink-0 flex items-center justify-center text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-900/40"
            title="Attach file (PDF, DOCX, TXT, Image)"
            aria-label="Attach file"
            disabled={sending}
          >
            <Paperclip size={17} />
          </button>

          <textarea
            className="chat-input"
            rows="1"
            placeholder={attachedFile ? `Ask about ${attachedFile.name} or click send to analyze...` : 'Ask a question, speak with mic, or attach a file...'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={sending}
          />

          <button
            type="button"
            onClick={() => setVoiceLang(prev => (prev === 'en-IN' ? 'hi-IN' : 'en-IN'))}
            className="hidden sm:inline-flex items-center justify-center px-2 py-2 rounded-lg text-[10px] font-bold border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-teal-400 cursor-pointer shrink-0"
            title="Toggle voice language (English / Hindi)"
          >
            {voiceLang === 'hi-IN' ? 'HI' : 'EN'}
          </button>

          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`btn btn-icon shrink-0 flex items-center justify-center transition ${
              listening
                ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-md animate-pulse'
                : 'btn-secondary text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-900/40'
            }`}
            title={listening ? 'Stop listening' : 'Voice input (Speak your question)'}
            aria-label={listening ? 'Stop voice input' : 'Start voice input'}
            disabled={sending}
          >
            {listening ? <MicOff size={17} /> : <Mic size={17} />}
          </button>

          <button
            onClick={() => handleSendMessage()}
            className="btn btn-primary btn-icon shrink-0 flex items-center justify-center"
            disabled={sending || (!input.trim() && !attachedFile)}
            title="Send message"
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
