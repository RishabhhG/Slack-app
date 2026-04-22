'use client';

import { useEffect, useState } from 'react';
import { ConfigStatus } from '@/types';
import { api } from '@/lib/api';

interface Props {
  open: boolean;
  config: ConfigStatus | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function SetupModal({ open, config, onClose, onSaved }: Props) {
  const [yourName,    setYourName]    = useState('');
  const [ngrokUrl,    setNgrokUrl]    = useState('');
  const [slackToken,  setSlackToken]  = useState('');
  const [slackUserId, setSlackUserId] = useState('');
  const [saving,      setSaving]      = useState(false);

  useEffect(() => {
    if (config && open) {
      setYourName(config.yourName !== 'You' ? config.yourName : '');
      setNgrokUrl(config.ngrokUrl || '');
      setSlackUserId(config.slackUserId || '');
    }
  }, [config, open]);

  if (!open) return null;

  const redirectPreview = ngrokUrl
    ? `${ngrokUrl.replace(/\/$/, '')}/auth/slack/callback`
    : '…/auth/slack/callback';

  const save = async () => {
    setSaving(true);
    try {
      await api.saveSetup({
        yourName:    yourName    || undefined,
        ngrokUrl:    ngrokUrl    || undefined,
        slackToken:  slackToken  || undefined,
        slackUserId: slackUserId || undefined,
      });
      onSaved();
      onClose();
    } finally { setSaving(false); }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(26,23,20,0.4)',
        backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 100,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--cream)',
          borderRadius: 16,
          border: '1px solid var(--border-med)',
          width: 500,
          maxHeight: '88vh',
          overflowY: 'auto',
          boxShadow: 'var(--shadow-lg)',
        }}
        className="animate-fade-up"
      >
        {/* Modal header */}
        <div style={{
          padding: '24px 28px 20px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--cream-dark)',
          borderRadius: '16px 16px 0 0',
        }}>
          <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--ink-faint)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 6 }}>
            Configuration
          </div>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 22, color: 'var(--ink)', letterSpacing: '-0.02em', fontWeight: 400 }}>
            Connect your tools
          </h2>
          <p style={{ marginTop: 6, fontSize: 12.5, color: 'var(--ink-muted)', fontFamily: 'var(--font-sans)', lineHeight: 1.6 }}>
            Credentials stay local — sent only to Slack/Gmail APIs directly.
          </p>
        </div>

        {/* Body */}
        <div style={{ padding: '24px 28px 28px' }}>
          <Field label="Your name" hint="Used in the greeting">
            <Input value={yourName} onChange={setYourName} placeholder="e.g. Aryan" />
          </Field>

          <SectionLabel>🌐 ngrok — required for Slack OAuth</SectionLabel>

          <div style={{
            background: 'var(--cobalt-bg)',
            border: '1px solid rgba(27,79,216,0.15)',
            borderRadius: 8,
            padding: '10px 14px',
            fontSize: 12,
            color: 'var(--cobalt)',
            fontFamily: 'var(--font-sans)',
            marginBottom: 14,
            lineHeight: 1.6,
          }}>
            Slack doesn't allow <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11, background: 'rgba(27,79,216,0.1)', padding: '1px 4px', borderRadius: 3 }}>localhost</code> as a redirect.
            Run <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11, background: 'rgba(27,79,216,0.1)', padding: '1px 4px', borderRadius: 3 }}>ngrok http 3001</code> and paste the URL below.
          </div>

          <Field label="ngrok public URL" hint={<>Redirect URI: <code style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>{redirectPreview}</code></>}>
            <Input value={ngrokUrl} onChange={setNgrokUrl} placeholder="https://xxxx.ngrok-free.app" />
          </Field>

          <SectionLabel>Slack</SectionLabel>

          <Field label="Slack User Token (xoxp-…)" hint="Scopes needed: channels:history, search:read, chat:write, reactions:write">
            <Input value={slackToken} onChange={setSlackToken} placeholder="xoxp-..." type="password" />
          </Field>

          <Field label="Your Slack User ID" hint="Slack → Profile → ··· → Copy member ID">
            <Input value={slackUserId} onChange={setSlackUserId} placeholder="U0XXXXXXXXX" />
          </Field>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
            <button
              onClick={save}
              disabled={saving}
              style={{
                padding: '9px 22px',
                borderRadius: 8,
                background: 'var(--ink)',
                color: 'var(--cream)',
                border: 'none',
                fontSize: 13,
                fontWeight: 600,
                fontFamily: 'var(--font-sans)',
                cursor: 'pointer',
                opacity: saving ? 0.5 : 1,
                transition: 'opacity 0.12s',
              }}
            >
              {saving ? 'Saving…' : 'Save credentials'}
            </button>
            <button
              onClick={onClose}
              style={{
                padding: '9px 18px',
                borderRadius: 8,
                background: 'transparent',
                border: '1px solid var(--border-med)',
                color: 'var(--ink-soft)',
                fontSize: 13,
                fontFamily: 'var(--font-sans)',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          </div>

          {/* Setup guide */}
          <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Setup steps
            </div>
            <ol style={{ fontSize: 12, color: 'var(--ink-muted)', lineHeight: 2.1, paddingLeft: 18, fontFamily: 'var(--font-sans)' }}>
              <li>Run: <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11, background: 'var(--cream-darker)', padding: '1px 5px', borderRadius: 3 }}>ngrok http 3001</code></li>
              <li>Paste the https URL above → Save</li>
              <li>Go to <a href="https://api.slack.com/apps" target="_blank" style={{ color: 'var(--cobalt)' }}>api.slack.com/apps</a> → OAuth &amp; Permissions</li>
              <li>Add Redirect URL: <code style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>{redirectPreview}</code></li>
              <li>User Token Scopes: channels:history, channels:read, groups:history, im:history, search:read, users:read, chat:write, reactions:write</li>
              <li>Install app → copy the <strong style={{ color: 'var(--ink-soft)' }}>User OAuth Token</strong> (xoxp-…) above</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>
        {label}
      </label>
      {children}
      {hint && <p style={{ fontSize: 11, color: 'var(--ink-faint)', marginTop: 4, fontFamily: 'var(--font-sans)' }}>{hint}</p>}
    </div>
  );
}

function Input({ value, onChange, placeholder, type = 'text' }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        width: '100%',
        padding: '8px 12px',
        border: '1px solid var(--border-med)',
        borderRadius: 8,
        fontSize: 13,
        fontFamily: 'var(--font-sans)',
        background: 'var(--cream)',
        color: 'var(--ink)',
        outline: 'none',
        transition: 'border-color 0.12s',
      }}
      onFocus={e => (e.currentTarget.style.borderColor = 'var(--cobalt)')}
      onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-med)')}
    />
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 10,
      fontFamily: 'var(--font-mono)',
      color: 'var(--ink-faint)',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      marginTop: 20,
      marginBottom: 12,
      paddingTop: 16,
      borderTop: '1px solid var(--border)',
    }}>
      {children}
    </div>
  );
}
