import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { Send, FileText, ArrowLeft, MessageSquare, Bookmark, Compass, Sparkles, Copy, Check } from 'lucide-react';
import toast from '../utils/toast';
import MarkdownMessage from '../components/MarkdownMessage';

const ChatPage = () => {
  const { documentId } = useParams();
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error('Could not copy text');
    }
  };

  const [document, setDocument] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);

  const sampleQuestions = [
    "What is the termination clause?",
    "What penalties exist?",
    "What happens if payment is delayed?",
    "Who are the signing parties?"
  ];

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
    const query = textToSend || input;
    if (!query || query.trim().length === 0) return;

    if (!textToSend) setInput('');
    setSending(true);

    // Optimistically add user query to messages UI
    const tempUserMsg = { _id: `temp_u_${Date.now()}`, role: 'user', content: query, timestamp: new Date() };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const res = await apiFetch(`/api/chat/${documentId}`, {
        method: 'POST',
        body: JSON.stringify({ question: query }),
        timeoutMs: 40000
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate response');

      // Update state with updated session messages from backend (which includes assistant response + citations)
      setMessages(data.chatSession.messages);
    } catch (err) {
      toast.error(err.message);
      // Remove optimistic user message on error to avoid confusion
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
            <FileText size={18} className="text-blue-600" />
            <h3 className="font-display font-bold text-sm text-[var(--text-primary)] truncate max-w-md">
              {document ? document.fileName : 'Document QA'}
            </h3>
          </div>
        </div>
        <span className="text-[10px] font-bold text-[var(--text-muted)] bg-[var(--surface-2)] border border-[var(--border)] px-2.5 py-1 rounded-full uppercase tracking-wider">
          RAG Pipeline Active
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
                    className="p-3 bg-[var(--surface)] text-[11px] hover:border-blue-300 hover:bg-blue-50/50 text-[var(--text-secondary)] font-semibold rounded-lg border border-[var(--border)] transition"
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
                    className="self-end max-w-[82%] px-4 py-3 rounded-2xl rounded-br-sm bg-gradient-to-r from-blue-800 to-blue-600 text-white shadow-sm text-[13.5px] leading-relaxed"
                  >
                    <p className="whitespace-pre-wrap font-medium">{msg.content}</p>
                  </div>
                );
              }

              return (
                <div key={msgId} className="self-start w-full max-w-[92%] flex items-start gap-3">
                  <div className="shrink-0 w-8 h-8 mt-1 rounded-xl bg-gradient-to-br from-blue-700 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                    <Sparkles size={15} />
                  </div>
                  <div className="flex-1 min-w-0 bg-[var(--surface)] border border-[var(--border)] rounded-2xl rounded-tl-sm p-4 sm:p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-[var(--border)]">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                        Demystifier AI
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(cleanContent, msgId)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-blue-700 hover:bg-blue-50 dark:text-slate-400 dark:hover:text-blue-200 dark:hover:bg-slate-800 transition bg-transparent cursor-pointer"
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
                            <span>Copy</span>
                          </>
                        )}
                      </button>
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
                            <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-lg border-l-2 border-blue-500 text-[11px]">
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
                <span className="spinner w-4 h-4 border-2 border-t-blue-500"></span>
                <span className="text-xs text-[var(--text-muted)] font-medium">Generating AI answer...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Input Area */}
        <div className="chat-input-area">
          <textarea
            className="chat-input"
            rows="1"
            placeholder="Type your question here (e.g. What penalties exist?)..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={sending}
          />
          <button
            onClick={() => handleSendMessage()}
            className="btn btn-primary btn-icon flex items-center justify-center bg-blue-600 text-white hover:bg-blue-700"
            disabled={sending || !input.trim()}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
