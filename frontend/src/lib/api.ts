import { SlackChannel } from '@/types';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getConfigStatus: () =>
    req<import('@/types').ConfigStatus>('/api/config-status'),

  getInbox: () =>
    req<import('@/types').FeedItem[]>('/api/inbox'),

  markDone: (id: string, source: string) =>
    req<{ ok: boolean }>(`/api/item/${id}/done`, {
      method: 'POST',
      body: JSON.stringify({ source }),
    }),

  addRequest: (body: {
    title: string;
    raisedBy: string;
    type: string;
    priority: string;
    note?: string;
  }) =>
    req<{ ok: boolean }>('/api/request', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  saveSetup: (body: {
    slackToken?: string;
    slackUserId?: string;
    yourName?: string;
    ngrokUrl?: string;
  }) =>
    req<{ ok: boolean }>('/api/setup', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getThread: (channel: string, threadTs: string) =>
    req<{ replies: import('@/types').ThreadReply[] }>(
      `/api/slack/thread?channel=${encodeURIComponent(channel)}&thread_ts=${encodeURIComponent(threadTs)}`
    ),

  postReply: (channel: string, threadTs: string, text: string) =>
    req<{ ok: boolean }>('/api/slack/reply', {
      method: 'POST',
      body: JSON.stringify({ channel, thread_ts: threadTs, text }),
    }),

  addReaction: (channel: string, timestamp: string, emoji: string) =>
    req<{ ok: boolean }>('/api/slack/react', {
      method: 'POST',
      body: JSON.stringify({ channel, timestamp, emoji }),
    }),

  getActivity: () =>
    req<{
      channels: {
        id: string;
        name: string;
        total: number;
        myMentions: number;
        latest: string | null;
      }[];
    }>('/api/slack/activity'),

  getAllChannels: () =>
    req<{ channels: SlackChannel[] }>('/api/slack/channels/all'),

  getImportantChannels: () =>
    req<{ important: string[] }>('/api/slack/channels/important'),

  addImportantChannel: (channelId: string) =>
    req<{ ok: boolean }>('/api/slack/channel/important', {
      method: 'POST',
      body: JSON.stringify({ channelId }),
    }),

  removeImportantChannel: (channelId: string) =>
    req<{ ok: boolean }>('/api/slack/channel/unimportant', {
      method: 'POST',
      body: JSON.stringify({ channelId }),
    }),

  // Pipeline test endpoints (dev only)
  testPipeline: (body: {
    text: string;
    channel?: string;
    channel_type?: string;
    user?: string;
    senderName?: string;
    thread_ts?: string;
    threadSnippet?: string[];
  }) =>
    req<{ input: object; pipeline: object }>('/api/pipeline/test', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};