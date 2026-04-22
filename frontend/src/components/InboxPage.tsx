'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { FeedItem, ConfigStatus } from '@/types';
import { api } from '@/lib/api';
import Sidebar from '@/components/Sidebar';
import FeedItemRow from '@/components/FeedItemRow';
import ThreadDrawer from '@/components/ThreadDrawer';
import SetupModal from '@/components/SetupModal';
import MetricsBar from '@/components/MetricsBar';
import AddRequestPanel from '@/components/AddRequestPanel';
import ImportantChannelsModal from '@/components/ImportantChannelsModal';

type Filter   = 'all' | 'slack' | 'gmail' | 'direct';
type Urgency  = 'all' | 'high' | 'today';

const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function dateLabel() {
  const d = new Date();
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
function greeting(name: string) {
  const h = new Date().getHours();
  const g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return `${g}, ${name}`;
}

export default function InboxPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [allItems,    setAllItems]    = useState<FeedItem[]>([]);
  const [config,      setConfig]      = useState<ConfigStatus | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [filter,      setFilter]      = useState<Filter>('all');
  const [urgency,     setUrgency]     = useState<Urgency>('all');
  const [drawerItem,  setDrawerItem]  = useState<FeedItem | null>(null);
  const [setupOpen,   setSetupOpen]   = useState(false);
  const intervalRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const [importantOpen, setImportantOpen] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  // Handle OAuth redirect
  useEffect(() => {
    const connected = searchParams.get('connected');
    const error = searchParams.get('error');
    const errs: Record<string, string> = {
      slack_oauth_denied: 'You cancelled the Slack login.',
      slack_oauth_failed: 'Slack OAuth failed.',
      slack_callback_error: 'Slack login error.',
      google_callback_error: 'Google login error.',
    };
    if (connected || error) {
      if (error) alert(errs[error] || `Error: ${error}`);
      router.replace('/');
    }
  }, [searchParams, router]);

  const loadConfig = useCallback(async () => {
    const cfg = await api.getConfigStatus();
    setConfig(cfg);
  }, []);

  const loadInbox = useCallback(async () => {
    try {
      const items = await api.getInbox();
      setAllItems(items);
    } catch (e) {
      console.error('Inbox load failed', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
    loadInbox();
    intervalRef.current = setInterval(loadInbox, 3 * 60 * 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [loadConfig, loadInbox]);

  // Apply filters
  const visible = allItems.filter(item => {
    if (filter !== 'all' && item.source !== filter) return false;
    if (urgency === 'high' && item.priority !== 'high') return false;
    if (urgency === 'today') {
      const today = new Date(); today.setHours(0,0,0,0);
      if ((item.rawTime || 0) < today.getTime()) return false;
    }
    return true;
  });

  const urgent = visible.filter(i => i.priority === 'high');
  const rest   = visible.filter(i => i.priority !== 'high');
  const name   = config?.yourName || 'You';

  const handleDone = (id: string) => setAllItems(prev => prev.filter(i => i.id !== id));

  const chipStyle = (active: boolean): React.CSSProperties => ({
    fontSize: 11.5,
    fontFamily: 'var(--font-sans)',
    padding: '5px 14px',
    borderRadius: 20,
    border: active ? '1px solid var(--border-med)' : '1px solid var(--border)',
    background: active ? 'var(--cream-dark)' : 'transparent',
    color: active ? 'var(--ink)' : 'var(--ink-muted)',
    cursor: 'pointer',
    fontWeight: active ? 600 : 400,
    transition: 'all 0.12s',
  });

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '220px 1fr',
      height: '100vh',
      maxWidth: 1280,
      margin: '0 auto',
      background: 'var(--cream)',
      boxShadow: '0 0 0 1px var(--border)',
    }}>
      {/* Sidebar */}
      <Sidebar
        items={allItems}
        activeFilter={filter}
        onFilter={f => setFilter(f as Filter)}
        config={config}
        onOpenSetup={() => setSetupOpen(true)}
        onConnectSlack={() => { window.location.href = `${API_URL}/auth/slack`; }}
        onConnectGmail={() => { window.location.href = `${API_URL}/auth/google`; }}
        onOpenImportantChannels={() => setImportantOpen(true)}
      />

      {/* Main */}
      <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Topbar */}
        <div style={{
          padding: '18px 24px 16px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexShrink: 0,
          background: 'var(--cream)',
        }}>
          <div>
            {/* Eyebrow */}
            <div style={{
              fontSize: 9,
              fontFamily: 'var(--font-mono)',
              color: 'var(--ink-faint)',
              textTransform: 'uppercase',
              letterSpacing: '0.14em',
              marginBottom: 5,
            }}>
              {dateLabel()} · sorted by urgency
            </div>

            {/* Headline */}
            <h1 style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 22,
              fontWeight: 400,
              color: 'var(--ink)',
              letterSpacing: '-0.025em',
              lineHeight: 1.15,
            }}>
              {loading
                ? 'Loading your inbox…'
                : `${greeting(name)} — `}
              {!loading && (
                <span style={{ color: visible.length > 0 ? 'var(--vermillion)' : 'var(--jade)' }}>
                  {visible.length} item{visible.length === 1 ? '' : 's'}
                </span>
              )}
              {!loading && ' need you'}
            </h1>
          </div>

          {/* Filters + refresh */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
            <button style={chipStyle(urgency === 'all')}   onClick={() => setUrgency('all')}>All</button>
            <button style={chipStyle(urgency === 'high')}  onClick={() => setUrgency('high')}>Needs reply</button>
            <button style={chipStyle(urgency === 'today')} onClick={() => setUrgency('today')}>Today</button>
            <button
              onClick={loadInbox}
              style={{
                ...chipStyle(false),
                display: 'flex', alignItems: 'center', gap: 5,
              }}
            >
              <span style={{ fontSize: 13, lineHeight: 1 }}>↻</span> Refresh
            </button>
          </div>
        </div>

        {/* Metrics */}
        <MetricsBar items={allItems} />

        {/* Feed */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading ? (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', height: '100%',
              color: 'var(--ink-faint)', fontFamily: 'var(--font-mono)', fontSize: 12,
              gap: 12,
            }}>
              <LoadingDots />
              Fetching from your tools…
            </div>
          ) : visible.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              {urgent.length > 0 && (
                <>
                  <SectionHeader label="Urgent" count={urgent.length} accent="var(--vermillion)" />
                  {urgent.map((item, i) => (
                    <FeedItemRow key={item.id} item={item} index={i} onDone={handleDone} onOpenThread={setDrawerItem} />
                  ))}
                </>
              )}
              {rest.length > 0 && (
                <>
                  <SectionHeader label="Other items" count={rest.length} accent="var(--ink-faint)" />
                  {rest.map((item, i) => (
                    <FeedItemRow key={item.id} item={item} index={i + urgent.length} onDone={handleDone} onOpenThread={setDrawerItem} />
                  ))}
                </>
              )}
            </>
          )}
        </div>

        {/* Add Request */}
        <AddRequestPanel onAdded={loadInbox} />
      </div>

      {/* Thread Drawer */}
      <ThreadDrawer item={drawerItem} onClose={() => setDrawerItem(null)} />

      {/* Setup Modal */}
      <SetupModal
        open={setupOpen}
        config={config}
        onClose={() => setSetupOpen(false)}
        onSaved={() => { loadConfig(); loadInbox(); }}
      />
      <ImportantChannelsModal
  open={importantOpen}
  onClose={() => setImportantOpen(false)}
/>
    </div>
  );
}

function SectionHeader({ label, count, accent }: { label: string; count: number; accent: string }) {
  return (
    <div style={{
      position: 'sticky', top: 0, zIndex: 10,
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '7px 20px',
      background: 'var(--cream-dark)',
      borderBottom: '1px solid var(--border)',
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: '50%',
        background: accent, flexShrink: 0,
      }} />
      <span style={{
        fontSize: 9,
        fontFamily: 'var(--font-mono)',
        color: 'var(--ink-muted)',
        textTransform: 'uppercase',
        letterSpacing: '0.12em',
        fontWeight: 500,
      }}>
        {label}
      </span>
      <span style={{
        fontSize: 9,
        fontFamily: 'var(--font-mono)',
        color: 'var(--ink-faint)',
        marginLeft: 2,
      }}>
        · {count}
      </span>
    </div>
  );
}

function EmptyState() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      height: '100%', padding: '0 40px',
      textAlign: 'center',
    }}>
      <div style={{
        width: 52, height: 52,
        borderRadius: 16,
        background: 'var(--jade-bg)',
        border: '1px solid rgba(26,122,74,0.15)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 24, marginBottom: 16,
      }}>
        ✓
      </div>
      <h3 style={{
        fontFamily: 'var(--font-serif)',
        fontSize: 20, fontWeight: 400,
        color: 'var(--ink)',
        letterSpacing: '-0.02em',
        marginBottom: 8,
      }}>
        All clear
      </h3>
      <p style={{
        fontSize: 13, color: 'var(--ink-muted)',
        fontFamily: 'var(--font-sans)',
        lineHeight: 1.6, maxWidth: 260,
      }}>
        Nothing needs your attention right now. Check back later.
      </p>
    </div>
  );
}

function LoadingDots() {
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      {[0,1,2].map(i => (
        <span key={i} style={{
          width: 6, height: 6, borderRadius: '50%',
          background: 'var(--ink-faint)',
          animation: 'pulse-dot 1.2s ease-in-out infinite',
          animationDelay: `${i * 0.2}s`,
          display: 'block',
        }} />
      ))}
    </div>
  );
}
