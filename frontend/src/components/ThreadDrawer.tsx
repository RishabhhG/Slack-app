'use client';

import { useEffect, useRef, useState } from 'react';
import { FeedItem, ThreadReply } from '@/types';
import { api } from '@/lib/api';

interface Props {
  item: FeedItem | null;
  onClose: () => void;
}

const QUICK_EMOJIS = [
  { label: '👍', name: 'thumbsup' },
  { label: '✅', name: 'white_check_mark' },
  { label: '👀', name: 'eyes' },
  { label: '🎉', name: 'tada' },
  { label: '❤️', name: 'heart' },
  { label: '🔥', name: 'fire' },
];

export default function ThreadDrawer({ item, onClose }: Props) {
  const [replies, setReplies]       = useState<ThreadReply[]>([]);
  const [loading, setLoading]       = useState(false);
  const [replyText, setReplyText]   = useState('');
  const [sending, setSending]       = useState(false);
  const bodyRef                     = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!item) return;
    setReplies([]);
    setLoading(true);
    if (!item.channelId) { setLoading(false); return; }
    api.getThread(item.channelId, item.slackTs || item.threadTs || '')
      .then(d => setReplies(d.replies))
      .catch(() => setReplies([]))
      .finally(() => setLoading(false));
  }, [item]);

  useEffect(() => {
    if (replies.length && bodyRef.current)
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [replies]);

  const sendReply = async () => {
    if (!item?.channelId || !replyText.trim()) return;
    setSending(true);
    try {
      await api.postReply(item.channelId, item.slackTs || '', replyText.trim());
      setReplyText('');
      const data = await api.getThread(item.channelId, item.slackTs || item.threadTs || '');
      setReplies(data.replies);
    } finally { setSending(false); }
  };

  const isOpen = !!item;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(26,23,20,0.3)',
          backdropFilter: 'blur(2px)',
          zIndex: 50,
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'opacity 0.2s ease',
        }}
      />

      {/* Panel */}
      <div style={{
        position: 'fixed', right: 0, top: 0,
        width: 440, height: '100%',
        background: 'var(--cream)',
        borderLeft: '1px solid var(--border-med)',
        boxShadow: 'var(--shadow-lg)',
        zIndex: 51,
        display: 'flex', flexDirection: 'column',
        transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
        transition: 'transform 0.22s cubic-bezier(0.32, 0.72, 0, 1)',
      }}>
        {/* Header */}
        <div style={{
          padding: '18px 22px 16px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
          background: 'var(--cream-dark)',
        }}>
          <div>
            <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--ink-faint)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 4 }}>
              {item?.isDm ? 'Direct Message' : 'Thread'}
            </div>
            <h3 style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 16, fontWeight: 400,
              color: 'var(--ink)',
              letterSpacing: '-0.02em',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: 340,
            }}>
              {item?.isDm ? item?.raisedBy : item?.channel ? `#${item.channel}` : 'Thread'}
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: '1px solid var(--border)',
              width: 28, height: 28, borderRadius: 6,
              cursor: 'pointer', color: 'var(--ink-muted)',
              fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, marginTop: 2,
              transition: 'all 0.12s',
            }}
          >
            ✕
          </button>
        </div>

        {/* Messages */}
        <div ref={bodyRef} style={{ flex: 1, overflowY: 'auto', padding: '16px 18px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ink-faint)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
              Loading thread…
            </div>
          ) : !item?.channelId ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ink-faint)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
              No channel info available.
            </div>
          ) : replies.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ink-faint)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
              No messages found.
            </div>
          ) : replies.map(msg => (
            <div key={msg.ts} style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: msg.isMe ? 'flex-end' : 'flex-start',
              marginBottom: 14,
              maxWidth: '88%',
              marginLeft: msg.isMe ? 'auto' : 0,
            }}>
              {!msg.isMe && (
                <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)', marginBottom: 4, marginLeft: 2 }}>
                  {msg.name}
                </div>
              )}
              <div style={{
                padding: '9px 14px',
                borderRadius: msg.isMe ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
                background: msg.isMe ? 'var(--cobalt)' : 'var(--cream-darker)',
                color: msg.isMe ? '#fff' : 'var(--ink)',
                fontSize: 13,
                fontFamily: 'var(--font-sans)',
                lineHeight: 1.5,
                border: msg.isMe ? 'none' : '1px solid var(--border)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}>
                {msg.text}
              </div>
              {msg.reactions.length > 0 && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 5 }}>
                  {msg.reactions.map(r => (
                    <span key={r.emoji} style={{
                      fontSize: 11, padding: '2px 7px', borderRadius: 20,
                      background: 'var(--cream-dark)', border: '1px solid var(--border)',
                      color: 'var(--ink-soft)',
                    }}>
                      :{r.emoji}: {r.count}
                    </span>
                  ))}
                </div>
              )}
              <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--ink-faint)', marginTop: 4 }}>
                {msg.time}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        {item?.channelId && (
          <div style={{ borderTop: '1px solid var(--border)', padding: '12px 18px 16px', background: 'var(--cream-dark)' }}>
            {/* Quick emojis */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              {QUICK_EMOJIS.map(e => (
                <button
                  key={e.name}
                  onClick={async () => {
                    if (!item.channelId || !item.slackTs) return;
                    await api.addReaction(item.channelId, item.slackTs, e.name);
                  }}
                  style={{ fontSize: 18, background: 'none', border: 'none', cursor: 'pointer', lineHeight: 1, transition: 'transform 0.1s' }}
                  onMouseEnter={el => (el.currentTarget.style.transform = 'scale(1.3)')}
                  onMouseLeave={el => (el.currentTarget.style.transform = 'scale(1)')}
                >
                  {e.label}
                </button>
              ))}
            </div>

            {/* Reply input */}
            <div style={{ display: 'flex', gap: 8 }}>
              <textarea
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) sendReply(); }}
                rows={2}
                placeholder="Reply in thread… (⌘↵ to send)"
                style={{
                  flex: 1, padding: '9px 12px',
                  border: '1px solid var(--border-med)',
                  borderRadius: 8, fontSize: 13,
                  fontFamily: 'var(--font-sans)',
                  background: 'var(--cream)',
                  color: 'var(--ink)',
                  outline: 'none', resize: 'none',
                  transition: 'border-color 0.12s',
                }}
                onFocus={e => (e.currentTarget.style.borderColor = 'var(--cobalt)')}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-med)')}
              />
              <button
                onClick={sendReply}
                disabled={sending || !replyText.trim()}
                style={{
                  padding: '0 18px', borderRadius: 8,
                  background: 'var(--cobalt)', color: '#fff',
                  border: 'none', fontSize: 13, fontWeight: 600,
                  fontFamily: 'var(--font-sans)',
                  cursor: 'pointer', opacity: (sending || !replyText.trim()) ? 0.4 : 1,
                  transition: 'opacity 0.12s',
                }}
              >
                Send
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
