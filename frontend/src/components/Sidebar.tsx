'use client';

import { ConfigStatus, FeedItem } from '@/types';
import { useRouter, usePathname } from "next/navigation";

type Filter = 'all' | 'slack' | 'gmail' | 'direct';

interface Props {
  items: FeedItem[];
  activeFilter: Filter;
  onFilter: (f: Filter) => void;
  config: ConfigStatus | null;
  onOpenSetup: () => void;
  onConnectSlack: () => void;
  onConnectGmail: () => void;
  onOpenImportantChannels: () => void;
}

const NAV_ITEMS: { key: Filter; label: string; dot: string }[] = [
  { key: 'all',    label: 'Everything',      dot: '#1A1714' },
  { key: 'slack',  label: 'Slack',           dot: '#E84332' },
  { key: 'gmail',  label: 'Email',           dot: '#C9860A' },
  { key: 'direct', label: 'Direct requests', dot: '#7C4DCC' },
];

export default function Sidebar({
  items,
  activeFilter,
  onFilter,
  config,
  onOpenSetup,
  onConnectSlack,
  onConnectGmail,
  onOpenImportantChannels
}: Props) {

  const router = useRouter();
  const pathname = usePathname();

  const counts: Record<Filter, number> = {
    all:    items.length,
    slack:  items.filter(i => i.source === 'slack').length,
    gmail:  items.filter(i => i.source === 'gmail').length,
    direct: items.filter(i => i.source === 'direct').length,
  };

  return (
    <aside style={{
      background: 'var(--cream-dark)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      userSelect: 'none',
    }}>

      {/* Logo */}
      <div style={{ padding: '24px 22px 18px', borderBottom: '1px solid var(--border)' }}>
        <div style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 21,
          color: 'var(--ink)',
          letterSpacing: '-0.03em',
          lineHeight: 1,
          display: 'flex',
          alignItems: 'baseline',
          gap: 1,
        }}>
          reply
          <span style={{ color: 'var(--ink-muted)', fontStyle: 'italic' }}>
            queue
          </span>
        </div>

        <div style={{
          marginTop: 5,
          fontSize: 9,
          fontFamily: 'var(--font-mono)',
          color: 'var(--ink-faint)',
          textTransform: 'uppercase',
          letterSpacing: '0.15em',
        }}>
          PM · Inbox
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '10px 10px', overflowY: 'auto' }}>

        {/* Sources */}
        <div style={{
          fontSize: 9,
          fontFamily: 'var(--font-mono)',
          color: 'var(--ink-faint)',
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          padding: '6px 12px 8px'
        }}>
          Sources
        </div>

        {NAV_ITEMS.map(({ key, label, dot }) => {
          const isActive = activeFilter === key;
          const count = counts[key];

          return (
            <button
              key={key}
              onClick={() => onFilter(key)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '7px 12px',
                borderRadius: 8,
                marginBottom: 1,
                border: isActive ? '1px solid var(--border-med)' : '1px solid transparent',
                background: isActive ? 'var(--cream)' : 'transparent',
                cursor: 'pointer',
                transition: 'all 0.12s ease',
                boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
              }}
            >
              <span style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: dot,
                flexShrink: 0,
                opacity: isActive ? 1 : 0.45,
              }} />

              <span style={{
                flex: 1,
                textAlign: 'left',
                fontSize: 13,
                fontFamily: 'var(--font-sans)',
                fontWeight: isActive ? 600 : 400,
                color: isActive ? 'var(--ink)' : 'var(--ink-soft)',
              }}>
                {label}
              </span>

              {count > 0 && (
                <span style={{
                  fontSize: 10,
                  fontFamily: 'var(--font-mono)',
                  padding: '1px 6px',
                  borderRadius: 20,
                  background: key === 'slack'
                    ? 'rgba(232,67,50,0.12)'
                    : 'rgba(26,23,20,0.07)',
                  color: key === 'slack'
                    ? 'var(--vermillion)'
                    : 'var(--ink-muted)',
                }}>
                  {count}
                </span>
              )}

            </button>
          );
        })}

        {/* Views Section */}
        <div style={{
          marginTop: 14,
          fontSize: 9,
          fontFamily: 'var(--font-mono)',
          color: 'var(--ink-faint)',
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          padding: '10px 12px 8px'
        }}>
          Views
        </div>

        {/* Calendar */}
        <button
          onClick={() => router.push("/calendar")}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '7px 12px',
            borderRadius: 8,
            marginBottom: 1,
            border: pathname === "/calendar"
              ? '1px solid var(--border-med)'
              : '1px solid transparent',
            background: pathname === "/calendar"
              ? 'var(--cream)'
              : 'transparent',
            cursor: 'pointer',
          }}
        >
          <span style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: '#2E86DE',
            opacity: 0.8
          }} />

          <span style={{
            flex: 1,
            textAlign: 'left',
            fontSize: 13,
            fontFamily: 'var(--font-sans)',
            fontWeight: pathname === "/calendar" ? 600 : 400,
            color: pathname === "/calendar"
              ? 'var(--ink)'
              : 'var(--ink-soft)',
          }}>
            Calendar
          </span>
        </button>

      </nav>

      {/* Footer */}
      <div style={{ borderTop: '1px solid var(--border)', padding: '14px 22px 20px' }}>

        <div style={{
          fontSize: 9,
          fontFamily: 'var(--font-mono)',
          color: 'var(--ink-faint)',
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          marginBottom: 10
        }}>
          Integrations
        </div>

        <ConnRow
          label="Slack"
          connected={!!config?.hasSlack}
          onAction={!config?.hasSlack ? onConnectSlack : undefined}
        />

        <ConnRow
          label="Gmail"
          connected={!!config?.hasGmail}
          onAction={!config?.hasGmail ? onConnectGmail : undefined}
        />

        <button
          onClick={onOpenSetup}
          style={{
            marginTop: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
            color: 'var(--cobalt)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
            fontFamily: 'var(--font-sans)',
          }}
        >
          ⚙ Settings
        </button>

        <button
          onClick={onOpenImportantChannels}
          style={{
            marginTop: 10,
            fontSize: 11,
            color: 'var(--ink)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'var(--font-sans)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          ⭐ Mark Important Channels
        </button>

      </div>

    </aside>
  );
}


function ConnRow({
  label,
  connected,
  onAction
}: {
  label: string;
  connected: boolean;
  onAction?: () => void;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
      <span style={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: connected ? 'var(--jade)' : 'var(--ink-faint)',
      }} />

      <span style={{
        fontSize: 12,
        color: 'var(--ink-soft)',
        flex: 1,
        fontFamily: 'var(--font-sans)'
      }}>
        {label}
        {connected && (
          <span style={{
            color: 'var(--jade)',
            marginLeft: 3,
            fontSize: 10
          }}>
            ✓
          </span>
        )}
      </span>

      {!connected && onAction && (
        <button
          onClick={onAction}
          style={{
            fontSize: 11,
            color: 'var(--cobalt)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'var(--font-sans)'
          }}
        >
          Connect →
        </button>
      )}

    </div>
  );
}