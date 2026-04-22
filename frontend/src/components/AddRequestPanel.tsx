'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

interface Props { onAdded: () => void }

export default function AddRequestPanel({ onAdded }: Props) {
  const [title,    setTitle]    = useState('');
  const [raisedBy, setRaisedBy] = useState('');
  const [type,     setType]     = useState('Request');
  const [priority, setPriority] = useState('medium');
  const [loading,  setLoading]  = useState(false);
  const [expanded, setExpanded] = useState(false);

  const submit = async () => {
    if (!title.trim() || !raisedBy.trim()) return;
    setLoading(true);
    try {
      await api.addRequest({ title: title.trim(), raisedBy: raisedBy.trim(), type, priority });
      setTitle(''); setRaisedBy(''); setExpanded(false);
      onAdded();
    } finally { setLoading(false); }
  };

  const inputStyle: React.CSSProperties = {
    padding: '7px 11px',
    border: '1px solid var(--border-med)',
    borderRadius: 7,
    fontSize: 12.5,
    fontFamily: 'var(--font-sans)',
    background: 'var(--cream)',
    color: 'var(--ink)',
    outline: 'none',
    transition: 'border-color 0.12s',
  };

  return (
    <div style={{
      borderTop: '1px solid var(--border)',
      background: 'var(--cream-dark)',
      padding: expanded ? '14px 20px 18px' : '12px 20px',
      flexShrink: 0,
      transition: 'padding 0.15s',
    }}>
      {!expanded ? (
        <button
          onClick={() => setExpanded(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            fontSize: 12, color: 'var(--ink-muted)',
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-sans)',
            padding: 0,
          }}
        >
          <span style={{
            width: 20, height: 20, borderRadius: 6,
            border: '1px dashed var(--border-med)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, color: 'var(--ink-faint)',
          }}>+</span>
          Add direct request
        </button>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--ink-faint)', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
              New Direct Request
            </span>
            <button onClick={() => setExpanded(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-faint)', fontSize: 13 }}>✕</button>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()}
              placeholder="Request title…"
              style={{ ...inputStyle, flex: '2 1 160px' }}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--cobalt)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-med)')}
            />
            <input
              value={raisedBy}
              onChange={e => setRaisedBy(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()}
              placeholder="Raised by"
              style={{ ...inputStyle, flex: '1 1 100px' }}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--cobalt)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-med)')}
            />
            <select value={type} onChange={e => setType(e.target.value)}
              style={{ ...inputStyle, width: 120, cursor: 'pointer' }}>
              {['Request','Issue','Question','Review','Approval'].map(t => <option key={t}>{t}</option>)}
            </select>
            <select value={priority} onChange={e => setPriority(e.target.value)}
              style={{ ...inputStyle, width: 100, cursor: 'pointer' }}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button
              onClick={submit}
              disabled={loading || !title.trim() || !raisedBy.trim()}
              style={{
                padding: '7px 18px',
                borderRadius: 7,
                background: 'var(--ink)',
                color: 'var(--cream)',
                border: 'none',
                fontSize: 12.5,
                fontWeight: 600,
                fontFamily: 'var(--font-sans)',
                cursor: 'pointer',
                opacity: (loading || !title.trim() || !raisedBy.trim()) ? 0.4 : 1,
                transition: 'opacity 0.12s',
                whiteSpace: 'nowrap',
              }}
            >
              {loading ? 'Adding…' : 'Add →'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
