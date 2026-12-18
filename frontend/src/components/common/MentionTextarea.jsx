import { useEffect, useMemo, useRef, useState } from 'react';

export default function MentionTextarea({
  value,
  onChange,
  users = [],
  placeholder = 'Write a comment... Type @ to mention a teammate',
  rows = 3,
}) {
  const textareaRef = useRef(null);
  const [mentionMatch, setMentionMatch] = useState(null); // { start, end, query }
  const [activeIdx, setActiveIdx] = useState(0);

  const detectMention = (text, cursorPos) => {
    const before = (text || '').slice(0, cursorPos);
    const match = before.match(/(?:^|\s)@([A-Za-z0-9_.\-]*)$/);
    if (!match) {
      setMentionMatch(null);
      return;
    }
    const query = match[1] || '';
    const start = cursorPos - query.length - 1; // index of '@'
    setMentionMatch({ start, end: cursorPos, query });
  };

  const suggestions = useMemo(() => {
    if (!mentionMatch) return [];
    const q = mentionMatch.query.toLowerCase();
    return users
      .filter((u) => {
        if (!q) return true;
        return (
          (u.username || '').toLowerCase().includes(q) ||
          (u.fullName || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [mentionMatch, users]);

  useEffect(() => {
    setActiveIdx(0);
  }, [mentionMatch?.query]);

  const insertMention = (userObj) => {
    if (!mentionMatch || !userObj) return;
    const before = (value || '').slice(0, mentionMatch.start);
    const after = (value || '').slice(mentionMatch.end);
    const inserted = `@${userObj.username} `;
    const nextValue = `${before}${inserted}${after}`;
    onChange(nextValue);
    setMentionMatch(null);

    const nextCursor = before.length + inserted.length;
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    }, 0);
  };

  const handleKeyDown = (e) => {
    if (!mentionMatch || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      insertMention(suggestions[activeIdx]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setMentionMatch(null);
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      <textarea
        ref={textareaRef}
        className="sf-textarea"
        rows={rows}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          detectMention(e.target.value, e.target.selectionStart ?? e.target.value.length);
        }}
        onClick={(e) => detectMention(e.target.value, e.target.selectionStart ?? 0)}
        onKeyUp={(e) => {
          if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) {
            detectMention(e.target.value, e.target.selectionStart ?? 0);
          }
        }}
        onKeyDown={handleKeyDown}
      />

      {mentionMatch && suggestions.length > 0 && (
        <div
          className="sf-card"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 'calc(100% + 4px)',
            zIndex: 50,
            maxHeight: 220,
            overflowY: 'auto',
            padding: 6,
            boxShadow: '0 14px 36px rgba(0,0,0,0.20)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', padding: '3px 8px 5px', textTransform: 'uppercase' }}>
            Mention Teammate (↑↓ Enter)
          </div>
          {suggestions.map((u, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={u.userId}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertMention(u);
                }}
                onMouseEnter={() => setActiveIdx(idx)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '7px 10px',
                  borderRadius: 8,
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  background: active ? 'rgba(113, 189, 67, 0.14)' : 'transparent',
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #71BD43, #18A5DD)',
                      color: '#fff',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 11,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {(u.fullName || u.username || 'U')[0].toUpperCase()}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {u.fullName || u.username}
                    </div>
                    <div style={{ fontSize: 11, color: '#18A5DD' }}>@{u.username}</div>
                  </div>
                </div>
                {u.roleName && (
                  <span className="sf-badge badge-todo" style={{ fontSize: 10 }}>{u.roleName}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
