export type ArchiTalkWindowMode = 'split' | 'minimized' | 'maximized' | 'closed';
export type ArchiTalkTheme = 'dark' | 'light';

export interface FloatingBoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ArchiTalkMe {
  playerKey: string;
  friendCode: string;
  nickname: string;
  avatarData: string | null;
}

export interface ArchiTalkConversation {
  conversationId: string;
  friendKey: string;
  friendCode: string;
  nickname: string;
  avatarData: string | null;
  isOnline: boolean;
  lastSeenAt: number;
  currentWorldName: string | null;
  currentRoomId: string | null;
  lastMessageAt: number | null;
  lastMessagePreview: string | null;
  lastSenderKey: string | null;
  unreadCount: number;
}

export interface ArchiTalkIncomingFriendRequest {
  requestId: string;
  playerKey: string;
  friendCode: string;
  nickname: string;
  avatarData: string | null;
  isAccountUser?: boolean;
  requestedAt: number;
  cloudRequestId?: string;
}

export interface ArchiTalkMessage {
  id: string;
  conversationId: string;
  senderKey: string;
  recipientKey: string;
  body: string;
  kind: 'text' | 'call_log';
  createdAt: number;
  readAt: number | null;
}

export type ArchiTalkCallStatus =
  | 'ringing'
  | 'accepted'
  | 'active'
  | 'rejected'
  | 'cancelled'
  | 'ended'
  | 'missed';

export interface ArchiTalkCallRecord {
  callId: string;
  conversationId: string;
  callerKey: string;
  calleeKey: string;
  callerNickname: string;
  callerAvatarData: string | null;
  calleeNickname: string;
  calleeAvatarData: string | null;
  status: ArchiTalkCallStatus;
  createdAt: number;
  answeredAt: number | null;
  endedAt: number | null;
  endReason: string | null;
}

export type VoiceConnectionPhase =
  | 'idle'
  | 'ringing_out'
  | 'ringing_in'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'failed';

/**
 * Extensible participant media state. Currently carries audio controls;
 * `hasVideoTrack` / future video track slots allow adding video calls later cleanly.
 */
export interface VoiceParticipantState {
  identity: string;
  name: string;
  avatarData: string | null;
  isLocal: boolean;
  isSpeaking: boolean;
  isMuted: boolean;
  /** Playback volume scalar from 0 to 2.0 (1.0 = 100%) */
  volume: number;
  hasVideoTrack: boolean;
}
