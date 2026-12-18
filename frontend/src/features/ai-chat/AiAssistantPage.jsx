import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, Plus, Send, Trash2, MessageSquare, Building2, Bot, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useConfirm } from '../../context/ConfirmContext';

const QUICK_PROMPTS = [
  'Summarize active projects for this customer',
  'Which projects are overdue?',
  'Show high priority projects',
  'Give me a status breakdown',
];

function renderFormattedText(text) {
  const lines = String(text || '').split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <div key={i} style={{ minHeight: line.trim() ? 'auto' : 8, lineHeight: 1.55 }}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx}>{part.slice(2, -2)}</strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </div>
    );
  });
}

export default function AiAssistantPage() {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [customerId, setCustomerId] = useState('');
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: async () => (await apiClient.get('/clients')).data,
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['ai-chat-sessions', customerId],
    queryFn: async () =>
      (
        await apiClient.get('/ai-chat/sessions', {
          params: { customerId: customerId || undefined },
        })
      ).data,
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ['ai-chat-messages', activeSessionId],
    enabled: Boolean(activeSessionId),
    queryFn: async () => (await apiClient.get(`/ai-chat/sessions/${activeSessionId}/messages`)).data,
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const activeSession = sessions.find((s) => s.sessionId === activeSessionId) || null;

  const handleNewChat = () => {
    setActiveSessionId(null);
    setInput('');
  };

  const handleDeleteSession = async (e, session) => {
    e.stopPropagation();
    const ok = await confirm({
      title: 'Delete Conversation',
      message: `Delete "${session.title}" from saved AI history?`,
      confirmText: 'Delete',
    });
    if (!ok) return;
    try {
      await apiClient.delete(`/ai-chat/sessions/${session.sessionId}`);
      if (activeSessionId === session.sessionId) setActiveSessionId(null);
      qc.invalidateQueries({ queryKey: ['ai-chat-sessions'] });
      toast.success('Conversation deleted.');
    } catch {
      toast.error('Could not delete conversation.');
    }
  };

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setSending(true);
    if (!textOverride) setInput('');
    try {
      const res = await apiClient.post('/ai-chat/send', {
        sessionId: activeSessionId,
        customerId: customerId ? Number(customerId) : null,
        message: text,
      });
      const data = res.data;
      setActiveSessionId(data.sessionId);
      await qc.invalidateQueries({ queryKey: ['ai-chat-sessions'] });
      await qc.invalidateQueries({ queryKey: ['ai-chat-messages', data.sessionId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send message.');
      if (!textOverride) setInput(text);
    } finally {
      setSending(false);
    }
  };

  const selectedCustomerName = customerId
    ? clients.find((c) => String(c.clientId) === String(customerId))?.clientName || 'Selected Customer'
    : 'All Customers';

  return (
    <div className="page-stack">
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={20} style={{ color: 'var(--brand-primary)' }} /> AI Workspace Assistant
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Ask questions about your projects, deadlines, and priorities with customer-scoped saved chat history
          </p>
        </div>
        <button type="button" className="sf-btn sf-btn-primary sf-btn-sm" onClick={handleNewChat}>
          <Plus size={15} /> New Chat
        </button>
      </div>

      <div className="sidebar-split-grid">
        {/* Left History & Customer Filter Panel */}
        <div className="sf-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label className="sf-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={12} /> Customer Scope
            </label>
            <select
              className="sf-select"
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setActiveSessionId(null);
              }}
            >
              <option value="">All Customers</option>
              {clients.map((c) => (
                <option key={c.clientId} value={c.clientId}>
                  {c.clientName}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Saved History ({sessions.length})
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 440, overflowY: 'auto' }}>
            {sessions.length === 0 ? (
              <div style={{ padding: '18px 8px', textAlign: 'center', fontSize: 12.5, color: 'var(--text-muted)' }}>
                No saved chats yet for {selectedCustomerName}. Start a conversation!
              </div>
            ) : (
              sessions.map((s) => {
                const isActive = s.sessionId === activeSessionId;
                return (
                  <div
                    key={s.sessionId}
                    onClick={() => setActiveSessionId(s.sessionId)}
                    style={{
                      padding: '10px 11px',
                      borderRadius: 10,
                      border: isActive ? '1px solid var(--brand-primary)' : '1px solid var(--border)',
                      background: isActive ? 'var(--bg-active-blue)' : 'var(--bg-card)',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 12.5,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <MessageSquare size={12} style={{ flexShrink: 0, color: 'var(--brand-primary)' }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span>{s.customerName || 'All Customers'}</span>
                        <span>·</span>
                        <span>{new Date(s.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sf-btn sf-btn-ghost sf-btn-sm"
                      style={{ padding: '4px 6px', color: 'var(--fida-red)' }}
                      onClick={(e) => handleDeleteSession(e, s)}
                      title="Delete chat"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Main Chat Panel */}
        <div
          className="sf-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: 540,
            maxHeight: '72vh',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 14 }}>
              {activeSession ? activeSession.title : 'New AI Conversation'}
            </div>
            <span className="sf-badge badge-progress">
              Scope: {activeSession?.customerName || selectedCustomerName}
            </span>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {loadingMessages ? (
              <div style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)', fontSize: 13 }}>
                Loading conversation...
              </div>
            ) : messages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', maxWidth: 460, padding: '20px 10px' }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: 'var(--bg-active-blue)',
                    color: 'var(--brand-primary)',
                    display: 'grid',
                    placeItems: 'center',
                    margin: '0 auto 12px',
                  }}
                >
                  <Sparkles size={22} />
                </div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>
                  Ask anything about {selectedCustomerName}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 16 }}>
                  Your chat history is automatically saved per customer so you can pick up any thread later.
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  {QUICK_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className="sf-btn sf-btn-secondary sf-btn-sm"
                      onClick={() => sendMessage(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <div
                    key={m.messageId}
                    style={{
                      display: 'flex',
                      justifyContent: isUser ? 'flex-end' : 'flex-start',
                      gap: 10,
                      alignItems: 'flex-start',
                    }}
                  >
                    {!isUser && (
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 10,
                          background: 'var(--brand-gradient)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Bot size={16} />
                      </div>
                    )}
                    <div
                      style={{
                        maxWidth: '82%',
                        padding: '10px 14px',
                        borderRadius: 14,
                        fontSize: 13,
                        background: isUser ? 'var(--brand-gradient)' : 'var(--bg-disabled)',
                        color: isUser ? '#FFFFFF' : 'var(--text-primary)',
                        border: isUser ? 'none' : '1px solid var(--border)',
                        wordBreak: 'break-word',
                      }}
                    >
                      {renderFormattedText(m.content)}
                    </div>
                    {isUser && (
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 10,
                          background: 'var(--bg-active-blue)',
                          color: 'var(--brand-primary)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <User size={16} />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--text-muted)', fontSize: 12.5 }}>
                <Bot size={16} style={{ color: 'var(--brand-primary)' }} />
                <span>Thinking...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            style={{
              padding: 12,
              borderTop: '1px solid var(--border)',
              display: 'flex',
              gap: 10,
              alignItems: 'flex-end',
              background: 'var(--bg-card)',
            }}
          >
            <textarea
              className="sf-textarea"
              rows={2}
              style={{ flex: 1, minHeight: 44, maxHeight: 120, resize: 'none' }}
              placeholder={`Ask about ${selectedCustomerName}... (Enter to send)`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <button
              type="submit"
              className="sf-btn sf-btn-primary"
              disabled={sending || !input.trim()}
              style={{ height: 44 }}
            >
              <Send size={15} /> Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
