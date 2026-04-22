'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

type Channel = {
  id: string;
  name: string;
};

function getChannelColor(name: string): string {
  const palette = [
    '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6',
    '#EC4899', '#06B6D4', '#F97316', '#6366F1',
    '#14B8A6', '#EF4444', '#84CC16', '#A855F7',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

function ChannelDot({ name }: { name: string }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: getChannelColor(name),
        flexShrink: 0,
      }}
    />
  );
}

export default function ImportantChannelsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [important, setImportant] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const load = async () => {
      setLoading(true);
      const [allRes, impRes] = await Promise.all([
        api.getAllChannels(),
        api.getImportantChannels(),
      ]);
      setChannels(allRes.channels || []);
      setImportant(impRes.important || []);
      setLoading(false);
    };
    load();
  }, [open]);

  const toggle = (id: string) => {
    setImportant(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const save = async () => {
    setSaving(true);
    const original = await api.getImportantChannels();
    const originalSet = new Set(original.important || []);
    const toAdd = important.filter(id => !originalSet.has(id));
    const toRemove = [...originalSet].filter(id => !important.includes(id));
    await Promise.all([
      ...toAdd.map(id => api.addImportantChannel(id)),
      ...toRemove.map(id => api.removeImportantChannel(id)),
    ]);
    setSaving(false);
    onClose();
  };

  if (!open) return null;

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <span style={styles.title}>Mark Important Channels</span>
          <button onClick={onClose} style={styles.closeBtn} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <p style={styles.subtitle}>
          Prioritized channels will be surfaced first in your inbox.
        </p>

        <div style={styles.divider} />

        <div style={styles.listWrap}>
          {loading ? (
            <div style={styles.loadingWrap}>
              <span style={styles.loadingText}>Loading channels…</span>
            </div>
          ) : (
            channels.map(ch => {
              const checked = important.includes(ch.id);
              return (
                <label key={ch.id} style={styles.row(checked)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ChannelDot name={ch.name} />
                    <span style={styles.channelName}># {ch.name}</span>
                  </div>
                  <div style={styles.checkbox(checked)}>
                    {checked && (
                      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                        <path
                          d="M1 3.5L3.8 6.5L9 1"
                          stroke="white"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(ch.id)}
                      style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
                    />
                  </div>
                </label>
              );
            })
          )}
        </div>

        <div style={styles.divider} />

        <div style={styles.footer}>
          <span style={styles.selectedCount}>{important.length} selected</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onClose} style={styles.cancelBtn}>Cancel</button>
            <button onClick={save} disabled={saving} style={styles.saveBtn}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.35)',
    backdropFilter: 'blur(2px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  } as React.CSSProperties,

  modal: {
    background: '#ffffff',
    borderRadius: 14,
    width: 440,
    maxHeight: '80vh',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 8px 32px rgba(15,23,42,0.12), 0 1px 3px rgba(15,23,42,0.08)',
    border: '1px solid rgba(226,232,240,0.8)',
  } as React.CSSProperties,

  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '18px 20px 0',
  } as React.CSSProperties,

  title: {
    fontSize: 15,
    fontWeight: 600,
    color: '#0F172A',
    letterSpacing: '-0.01em',
  } as React.CSSProperties,

  subtitle: {
    fontSize: 13,
    color: '#64748B',
    margin: '4px 20px 14px',
    lineHeight: 1.5,
  } as React.CSSProperties,

  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    border: '1px solid #E2E8F0',
    background: 'transparent',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#94A3B8',
    padding: 0,
  } as React.CSSProperties,

  divider: {
    height: 1,
    background: '#F1F5F9',
  } as React.CSSProperties,

  listWrap: {
    overflowY: 'auto',
    flex: 1,
    padding: '6px 12px',
  } as React.CSSProperties,

  loadingWrap: {
    padding: '24px 8px',
    display: 'flex',
    justifyContent: 'center',
  } as React.CSSProperties,

  loadingText: {
    fontSize: 13,
    color: '#94A3B8',
  } as React.CSSProperties,

  row: (checked: boolean): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '9px 10px',
    borderRadius: 8,
    cursor: 'pointer',
    background: checked ? '#F0F7FF' : 'transparent',
    transition: 'background 0.1s',
    userSelect: 'none',
  }),

  channelName: {
    fontSize: 13.5,
    color: '#1E293B',
    letterSpacing: '-0.005em',
  } as React.CSSProperties,

  checkbox: (checked: boolean): React.CSSProperties => ({
    width: 18,
    height: 18,
    borderRadius: 5,
    border: checked ? '2px solid #2563EB' : '1.5px solid #CBD5E1',
    background: checked ? '#2563EB' : '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    position: 'relative',
    transition: 'all 0.12s',
  }),

  footer: {
    padding: '14px 20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  } as React.CSSProperties,

  selectedCount: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: 500,
  } as React.CSSProperties,

  cancelBtn: {
    height: 34,
    padding: '0 14px',
    borderRadius: 8,
    border: '1px solid #E2E8F0',
    background: 'transparent',
    color: '#475569',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
  } as React.CSSProperties,

  saveBtn: {
    height: 34,
    padding: '0 16px',
    borderRadius: 8,
    border: 'none',
    background: '#2563EB',
    color: '#fff',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    letterSpacing: '-0.01em',
  } as React.CSSProperties,
};