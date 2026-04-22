'use client';

import { useState } from 'react';
import { FeedItem } from '@/types';
import { api } from '@/lib/api';

interface Props {
  item: FeedItem;
  index: number;
  onDone: (id: string) => void;
  onOpenThread: (item: FeedItem) => void;
}

const SOURCE_CONFIG: Record<string, { label: string; color: string; bg: string; bar: string }> = {
  slack:  { label: 'Slack',  color: 'var(--vermillion)', bg: 'rgba(232,67,50,0.08)',  bar: 'var(--slack-accent)'  },
  gmail:  { label: 'Email',  color: 'var(--gold)',       bg: 'rgba(201,134,10,0.08)', bar: 'var(--gmail-accent)'  },
  direct: { label: 'Direct', color: '#7C4DCC',           bg: 'rgba(124,77,204,0.08)', bar: 'var(--direct-accent)' },
};

const DM_CONFIG = {
  label: 'DM', color: 'var(--dm-accent)',
  bg: 'rgba(27,127,168,0.08)', bar: 'var(--dm-accent)',
};

const PRIO_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  high:   { label: 'Urgent', color: 'var(--vermillion)', bg: 'rgba(232,67,50,0.10)'  },
  medium: { label: 'Normal', color: 'var(--gold)',       bg: 'rgba(201,134,10,0.10)' },
  low:    { label: 'Low',    color: 'var(--jade)',       bg: 'rgba(26,122,74,0.10)'  },
};

// Confidence badge — grey out UNCLEAR cards visually
const CONFIDENCE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  forced: { label: '⚡ Forced',  color: '#7C4DCC', bg: 'rgba(124,77,204,0.10)' },
  high:   { label: '● High',    color: 'var(--jade)',       bg: 'rgba(26,122,74,0.08)'  },
  low:    { label: '○ Low',     color: 'var(--ink-faint)',  bg: 'rgba(26,23,20,0.05)'   },
};

export default function FeedItemRow({ item, index, onDone, onOpenThread }: Props) {
  const [hovered, setHovered] = useState(false);
  const [doneLoading, setDoneLoading] = useState(false);

  const isDM    = item.isDm || item.type === 'Direct Message';
  const srcCfg  = isDM ? DM_CONFIG : (SOURCE_CONFIG[item.source] || SOURCE_CONFIG.direct);
  const prioCfg = PRIO_CONFIG[item.priority] || PRIO_CONFIG.medium;
  const confCfg = item.confidence ? CONFIDENCE_CONFIG[item.confidence] : null;

  // UNCLEAR cards are greyed out
  const isUnclear = item.type === 'UNCLEAR' || item.confidence === 'low';

  const handleClick = () => {
    if (item.source === 'slack') onOpenThread(item);
    else if (item.url) window.open(item.url, '_blank');
  };

  const handleDone = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setDoneLoading(true);
    await api.markDone(item.id, item.source);
    onDone(item.id);
  };

  const handleReact = async (e: React.MouseEvent, emoji: string) => {
    e.stopPropagation();
    if (!item.channelId || !item.slackTs) return;
    await api.addReaction(item.channelId, item.slackTs, emoji);
  };

  return (
    <div
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        gap: 0,
        borderBottom: '1px solid var(--border)',
        cursor: 'pointer',
        background: hovered
          ? 'rgba(26,23,20,0.02)'
          : isUnclear
          ? 'rgba(26,23,20,0.015)'   // subtle dim for low-confidence
          : 'transparent',
        transition: 'background 0.1s',
        opacity: isUnclear ? 0.75 : 1,
        animationDelay: `${index * 0.03}s`,
        animationFillMode: 'both',
        position: 'relative',
      }}
      className="animate-fade-up"
    >
      {/* Left accent bar */}
      <div style={{
        width: 3,
        flexShrink: 0,
        background: srcCfg.bar,
        opacity: hovered ? 1 : 0.5,
        transition: 'opacity 0.15s',
      }} />

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0, padding: '13px 16px 12px 14px' }}>

        {/* Tag row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>

          {/* Source chip */}
          <span style={{
            fontSize: 9,
            fontFamily: 'var(--font-mono)',
            fontWeight: 500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            padding: '2px 8px',
            borderRadius: 4,
            background: srcCfg.bg,
            color: srcCfg.color,
            border: `1px solid ${srcCfg.color}22`,
          }}>
            {srcCfg.label}
          </span>

          {/* Type chip — TASK / QUESTION / UNCLEAR */}
          {item.type && (
            <span style={{
              fontSize: 10,
              color: item.type === 'UNCLEAR'
                ? 'var(--ink-faint)'
                : item.type === 'QUESTION'
                ? 'var(--cobalt)'
                : 'var(--ink-muted)',
              fontFamily: 'var(--font-sans)',
              padding: '1px 7px',
              borderRadius: 4,
              border: '1px solid var(--border)',
              background: 'transparent',
            }}>
              {item.type}
            </span>
          )}

          {/* Confidence badge */}
          {confCfg && item.source === 'slack' && (
            <span style={{
              fontSize: 9,
              fontFamily: 'var(--font-mono)',
              padding: '1px 7px',
              borderRadius: 4,
              background: confCfg.bg,
              color: confCfg.color,
              border: `1px solid ${confCfg.color}33`,
            }}>
              {confCfg.label}
            </span>
          )}

          {/* Deadline badge */}
          {item.has_deadline && (
            <span style={{
              fontSize: 9,
              fontFamily: 'var(--font-mono)',
              padding: '1px 7px',
              borderRadius: 4,
              background: 'rgba(232,67,50,0.08)',
              color: 'var(--vermillion)',
              border: '1px solid rgba(232,67,50,0.2)',
            }}>
              ⏰ Deadline
            </span>
          )}

          {/* Thread badge */}
          {item.source === 'slack' && item.isThread && (
            <button
              onClick={e => { e.stopPropagation(); onOpenThread(item); }}
              style={{
                fontSize: 10, padding: '1px 7px', borderRadius: 4,
                background: 'rgba(27,79,216,0.08)', color: 'var(--cobalt)',
                border: '1px solid rgba(27,79,216,0.15)',
                cursor: 'pointer', fontFamily: 'var(--font-sans)',
              }}
            >
              ↩ Thread
            </button>
          )}

          {/* Mention count badge — show if > 1 */}
          {(item.mention_count ?? 1) > 1 && (
            <span style={{
              fontSize: 9,
              fontFamily: 'var(--font-mono)',
              padding: '1px 7px',
              borderRadius: 4,
              background: 'rgba(26,23,20,0.06)',
              color: 'var(--ink-muted)',
              border: '1px solid var(--border)',
            }}>
              ×{item.mention_count} mentions
            </span>
          )}

          {/* High priority dot */}
          {item.priority === 'high' && (
            <span style={{
              width: 6, height: 6, borderRadius: '50%',
              background: 'var(--vermillion)',
              marginLeft: 2, flexShrink: 0,
              boxShadow: '0 0 0 2px rgba(232,67,50,0.2)',
            }} />
          )}
        </div>

        {/* Title */}
        <p style={{
          fontSize: 13.5,
          fontWeight: 500,
          color: isUnclear ? 'var(--ink-muted)' : 'var(--ink)',
          fontFamily: 'var(--font-sans)',
          lineHeight: 1.4,
          marginBottom: 4,
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
        }}>
          {item.title}
        </p>

        {/* Meta */}
        <p style={{
          fontSize: 11.5,
          color: 'var(--ink-muted)',
          fontFamily: 'var(--font-sans)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}>
          {item.meta}
        </p>

        {/* Layer indicator — dev helper, subtle */}
        {item.layer != null && (
          <p style={{
            fontSize: 9,
            color: 'var(--ink-faint)',
            fontFamily: 'var(--font-mono)',
            marginTop: 4,
            letterSpacing: '0.06em',
          }}>
            Layer {item.layer}{item.llmLabel ? ` · ${item.llmLabel}` : ''}
          </p>
        )}
      </div>

      {/* Right column */}
      <div style={{
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 6,
        padding: '13px 18px 12px 8px',
        minWidth: 100,
      }}>
        {/* Time */}
        <span style={{
          fontSize: 10,
          fontFamily: 'var(--font-mono)',
          color: 'var(--ink-faint)',
          whiteSpace: 'nowrap',
        }}>
          {item.time}
        </span>

        {/* Priority badge */}
        <span style={{
          fontSize: 9,
          fontFamily: 'var(--font-mono)',
          fontWeight: 500,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          padding: '2px 8px',
          borderRadius: 4,
          background: prioCfg.bg,
          color: prioCfg.color,
        }}>
          {prioCfg.label}
        </span>

        {/* Action buttons — show on hover */}
        <div style={{
          display: 'flex',
          gap: 4,
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
          opacity: hovered ? 1 : 0,
          transition: 'opacity 0.15s',
          marginTop: 2,
        }}>
          {item.source === 'slack' && item.channelId && (
            <>
              <ActionBtn onClick={e => { e.stopPropagation(); onOpenThread(item); }}>Reply</ActionBtn>
              <ActionBtn onClick={e => handleReact(e, 'thumbsup')}>👍</ActionBtn>
              <ActionBtn onClick={e => handleReact(e, 'white_check_mark')}>✅</ActionBtn>
            </>
          )}
          <button
            onClick={handleDone}
            disabled={doneLoading}
            style={{
              fontSize: 10,
              fontFamily: 'var(--font-mono)',
              fontWeight: 500,
              letterSpacing: '0.04em',
              padding: '3px 10px',
              borderRadius: 4,
              border: '1px solid var(--jade)',
              background: 'var(--jade-bg)',
              color: 'var(--jade)',
              cursor: 'pointer',
              opacity: doneLoading ? 0.5 : 1,
              transition: 'all 0.12s',
              whiteSpace: 'nowrap',
            }}
          >
            {doneLoading ? '…' : 'Done ✓'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ActionBtn({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: (e: React.MouseEvent) => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        fontSize: 10,
        fontFamily: 'var(--font-mono)',
        padding: '3px 8px',
        borderRadius: 4,
        border: '1px solid var(--border-med)',
        background: 'var(--cream)',
        color: 'var(--ink-soft)',
        cursor: 'pointer',
        transition: 'all 0.1s',
      }}
    >
      {children}
    </button>
  );
}