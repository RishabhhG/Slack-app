import { FeedItem } from '@/types';

interface Props { items: FeedItem[] }

export default function MetricsBar({ items }: Props) {
  const awaiting = items.filter(i => i.type === 'Reply expected' || i.type === 'Mention' || i.type === 'Direct Message').length;
  const slack    = items.filter(i => i.source === 'slack').length;
  const direct   = items.filter(i => i.source === 'direct').length;
  const total    = items.length;

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      borderBottom: '1px solid var(--border)',
      flexShrink: 0,
    }}>
      <Stat label="Awaiting reply"  value={awaiting} accent="var(--vermillion)" last={false} />
      <Stat label="Slack mentions"  value={slack}    accent="var(--gold)"       last={false} />
      <Stat label="Open requests"   value={direct}   accent="var(--cobalt)"     last={false} />
      <Stat label="Total open"      value={total}    accent="var(--jade)"       last={true}  />
    </div>
  );
}

function Stat({ label, value, accent, last }: { label: string; value: number; accent: string; last: boolean }) {
  return (
    <div style={{
      padding: '14px 22px',
      borderRight: last ? 'none' : '1px solid var(--border)',
      background: 'var(--cream)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Decorative accent line at top */}
      <div style={{
        position: 'absolute',
        top: 0, left: 22, right: 22,
        height: 2,
        background: accent,
        borderRadius: '0 0 2px 2px',
        opacity: value > 0 ? 0.6 : 0.15,
      }} />

      <div style={{
        fontSize: 9,
        fontFamily: 'var(--font-mono)',
        color: 'var(--ink-faint)',
        textTransform: 'uppercase',
        letterSpacing: '0.12em',
        marginBottom: 6,
        marginTop: 4,
      }}>
        {label}
      </div>

      <div style={{
        fontFamily: 'var(--font-serif)',
        fontSize: 30,
        lineHeight: 1,
        color: value > 0 ? accent : 'var(--ink-faint)',
        letterSpacing: '-0.03em',
        transition: 'color 0.3s',
      }}>
        {value}
      </div>
    </div>
  );
}
