export type Priority = 'high' | 'medium' | 'low';
export type Source = 'slack' | 'gmail' | 'direct';
export type ItemType = 'TASK' | 'QUESTION' | 'UNCLEAR' | 'Request' | string;
export type Confidence = 'high' | 'low' | 'forced';
export type LLMLabel = 'TASK' | 'QUESTION' | 'SOCIAL' | 'INFO' | 'UNCLEAR';

export interface FeedItem {
  id: string;
  source: Source;
  type: ItemType;
  title: string;
  meta: string;
  raisedBy: string;
  time: string;
  priority: Priority;
  url: string | null;
  rawTime: number;

  // Slack-specific
  channelId?: string;
  channel?: string;
  slackTs?: string;
  isDm?: boolean;
  isThread?: boolean;
  threadTs?: string;

  // Pipeline classification (new)
  confidence?: Confidence;
  llmLabel?: LLMLabel | null;
  layer?: 0 | 1 | 2 | null;
  has_deadline?: boolean;
  has_question_mark?: boolean;
  mention_count?: number;
  timeline?: { by: string; at: string; text: string }[];
}

export interface ConfigStatus {
  hasSlack: boolean;
  hasGmail: boolean;
  yourName: string;
  slackUserId: string;
  ngrokUrl: string;
}

export interface ThreadReply {
  ts: string;
  user: string;
  name: string;
  text: string;
  isMe: boolean;
  time: string;
  reactions: { emoji: string; count: number }[];
}

export interface SlackChannel {
  id: string;
  name: string;
  is_private?: boolean;
  is_member?: boolean;
}