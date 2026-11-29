import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiUrl } from '../apiBase';
import {
  fetchIncomingCloudFriendRequests,
  respondCloudFriendRequest,
  upsertCloudFriend,
} from '../firebase';
import { getOrCreateGuestFriendKey } from '../game/userConfig';
import { ArchiTalkVoiceClient } from './livekitClient';
import { tx } from '../i18n';
import type {
  ArchiTalkCallRecord,
  ArchiTalkConversation,
  ArchiTalkIncomingFriendRequest,
  ArchiTalkMe,
  ArchiTalkMessage,
  ArchiTalkTheme,
  ArchiTalkWindowMode,
  FloatingBoxRect,
  VoiceConnectionPhase,
  VoiceParticipantState,
} from './types';

const LS_ADDED_KEY = 'archepaw_architalk_added_v1';
const LS_THEME_KEY = 'archepaw_architalk_theme_v1';

function getInitialChatRect(): FloatingBoxRect {
  if (typeof window === 'undefined') return { x: 24, y: 80, w: 680, h: 500 };
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(Math.max(320, Math.round(vw * 0.52)), 740);
  const h = Math.min(Math.max(360, Math.round(vh * 0.72)), 580);
  const x = Math.max(12, vw - w - 20);
  const y = Math.max(56, Math.round((vh - h) / 2));
  return { x, y, w, h };
}

function getInitialCallRect(): FloatingBoxRect {
  if (typeof window === 'undefined') return { x: 24, y: 88, w: 320, h: 310 };
  const vw = window.innerWidth;
  const w = Math.min(340, Math.max(268, vw - 24));
  const h = 328;
  return { x: 18, y: 78, w, h };
}

function buildArchiTalkWsUrl(ticket: string): string {
  const api = apiUrl('/ws/architalk');
  let base: URL;
  if (api.startsWith('http://') || api.startsWith('https://')) {
    base = new URL(api);
  } else {
    base = new URL(api, window.location.origin);
  }
  base.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:';
  if (ticket) {
    base.searchParams.set('ticket', ticket);
  }
  return base.toString();
}

export interface UseArchiTalkParams {
  isAuthenticated: boolean;
  isOnline: boolean;
  firebaseUid?: string | null;
  getFirebaseIdToken: () => Promise<string | null>;
  onToast?: (message: string) => void;
}

export function useArchiTalk({
  isAuthenticated,
  isOnline,
  firebaseUid = null,
  getFirebaseIdToken,
  onToast,
}: UseArchiTalkParams) {
  const [archiTalkAdded, setArchiTalkAdded] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LS_ADDED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [theme, setThemeState] = useState<ArchiTalkTheme>(() => {
    try {
      return localStorage.getItem(LS_THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [windowMode, setWindowMode] = useState<ArchiTalkWindowMode>('closed');
  const [chatRect, setChatRect] = useState<FloatingBoxRect>(getInitialChatRect);
  const [callRect, setCallRect] = useState<FloatingBoxRect>(getInitialCallRect);

  const [me, setMe] = useState<ArchiTalkMe | null>(null);
  const [livekitConfigured, setLivekitConfigured] = useState<boolean>(true);
  const [conversations, setConversations] = useState<ArchiTalkConversation[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<ArchiTalkIncomingFriendRequest[]>([]);
  const [activeFriendKey, setActiveFriendKey] = useState<string | null>(null);
  const [messagesByFriend, setMessagesByFriend] = useState<Record<string, ArchiTalkMessage[]>>({});
  const [hasMoreByFriend, setHasMoreByFriend] = useState<Record<string, boolean>>({});
  const [loadingMessagesKey, setLoadingMessagesKey] = useState<string | null>(null);
  const [typingByFriend, setTypingByFriend] = useState<Record<string, boolean>>({});
  const [wsConnected, setWsConnected] = useState<boolean>(false);

  // Voice Call State
  const [activeCall, setActiveCall] = useState<ArchiTalkCallRecord | null>(null);
  const [incomingCalls, setIncomingCalls] = useState<ArchiTalkCallRecord[]>([]);
  const [voicePhase, setVoicePhase] = useState<VoiceConnectionPhase>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [participants, setParticipants] = useState<VoiceParticipantState[]>([]);
  const [micMuted, setMicMuted] = useState<boolean>(false);
  const [peerVolume, setPeerVolumeState] = useState<number>(1.0);
  const [callElapsedSec, setCallElapsedSec] = useState<number>(0);
  const [isScreenSharing, setIsScreenSharing] = useState<boolean>(false);
  const [screenShareTrack, setScreenShareTrack] = useState<MediaStreamTrack | null>(null);
  const [screenShareIdentity, setScreenShareIdentity] = useState<string | null>(null);
  const [callMinimized, setCallMinimized] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);
  const voiceClientRef = useRef<ArchiTalkVoiceClient | null>(null);
  const joinedCallIdRef = useRef<string | null>(null);
  const activeCallRef = useRef<ArchiTalkCallRecord | null>(null);
  const activeFriendRef = useRef<string | null>(null);
  const windowModeRef = useRef<ArchiTalkWindowMode>(windowMode);
  const meRef = useRef<ArchiTalkMe | null>(null);
  const typingExpiryRef = useRef<Record<string, number>>({});
  const lastTypingSentRef = useRef<number>(0);
  const ringToneTimerRef = useRef<number | null>(null);

  activeCallRef.current = activeCall;
  activeFriendRef.current = activeFriendKey;
  windowModeRef.current = windowMode;
  meRef.current = me;

  const setTheme = useCallback((next: ArchiTalkTheme) => {
    setThemeState(next);
    try {
      localStorage.setItem(LS_THEME_KEY, next);
    } catch {
      // ignore storage failure
    }
  }, []);

  const authFetch = useCallback(
    async (path: string, init?: RequestInit): Promise<Response> => {
      const headers: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
        'X-Guest-Friend-Key': getOrCreateGuestFriendKey(),
        ...((init?.headers as Record<string, string> | undefined) || {}),
      };
      const token = await getFirebaseIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      if (init?.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
      return fetch(apiUrl(path), {
        credentials: 'same-origin',
        ...init,
        headers,
      });
    },
    [getFirebaseIdToken],
  );

  // Clamp floating windows when viewport resizes
  useEffect(() => {
    const onResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setChatRect((prev) => {
        const w = Math.min(prev.w, Math.max(300, vw - 16));
        const h = Math.min(prev.h, Math.max(320, vh - 24));
        const x = Math.max(8, Math.min(prev.x, vw - w - 8));
        const y = Math.max(8, Math.min(prev.y, vh - h - 8));
        return { x, y, w, h };
      });
      setCallRect((prev) => {
        const w = Math.min(prev.w, Math.max(250, vw - 16));
        const h = Math.min(prev.h, Math.max(240, vh - 24));
        const x = Math.max(8, Math.min(prev.x, vw - w - 8));
        const y = Math.max(8, Math.min(prev.y, vh - h - 8));
        return { x, y, w, h };
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Subtle Web Audio chime for incoming calls
  const stopRingtone = useCallback(() => {
    if (ringToneTimerRef.current !== null) {
      window.clearInterval(ringToneTimerRef.current);
      ringToneTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (incomingCalls.length === 0) {
      stopRingtone();
      return;
    }
    const playBeep = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(783.99, now + 0.14);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.055, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
        window.setTimeout(() => {
          void ctx.close().catch(() => {});
        }, 450);
      } catch {
        // Autoplay restriction prior to user gesture
      }
    };
    playBeep();
    ringToneTimerRef.current = window.setInterval(playBeep, 2400);
    return () => stopRingtone();
  }, [incomingCalls.length, stopRingtone]);

  // Call duration timer
  useEffect(() => {
    if (voicePhase !== 'connected' && voicePhase !== 'reconnecting') {
      if (voicePhase === 'idle' || voicePhase === 'ringing_out') {
        setCallElapsedSec(0);
      }
      return;
    }
    const startAt = activeCall?.answeredAt || Date.now();
    const sync = () => {
      setCallElapsedSec(Math.max(0, Math.floor((Date.now() - startAt) / 1000)));
    };
    sync();
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, [voicePhase, activeCall?.answeredAt]);

  const disconnectVoiceClient = useCallback(async () => {
    joinedCallIdRef.current = null;
    if (voiceClientRef.current) {
      await voiceClientRef.current.disconnect(false);
    }
    setParticipants([]);
    setMicMuted(false);
    setIsScreenSharing(false);
    setScreenShareTrack(null);
    setScreenShareIdentity(null);
    setCallMinimized(false);
  }, []);

  const startScreenShare = useCallback(async () => {
    if (!voiceClientRef.current) return;
    const ok = await voiceClientRef.current.startScreenShare();
    if (ok) setIsScreenSharing(true);
  }, []);

  const stopScreenShare = useCallback(async () => {
    if (!voiceClientRef.current) return;
    await voiceClientRef.current.stopScreenShare();
    setIsScreenSharing(false);
  }, []);

  const joinLiveKitForCall = useCallback(
    async (call: ArchiTalkCallRecord) => {
      if (joinedCallIdRef.current === call.callId) return;
      joinedCallIdRef.current = call.callId;
      setVoiceError(null);
      setVoicePhase('connecting');

      try {
        const res = await authFetch('/api/livekit/token', {
          method: 'POST',
          body: JSON.stringify({ callId: call.callId }),
        });
        const data = (await res.json()) as {
          success?: boolean;
          url?: string;
          token?: string;
          identity?: string;
          error?: string;
        };
        if (!res.ok || !data.success || !data.url || !data.token) {
          throw new Error(
            data.error ||
              tx('음성 통화방 접속 토큰을 발급받지 못했습니다.', 'Failed to issue voice room access token.', '音声通話ルームの接続トークンを取得できませんでした。'),
          );
        }

        if (!voiceClientRef.current) {
          voiceClientRef.current = new ArchiTalkVoiceClient({
            onPhaseChange: (phase, errMsg) => {
              setVoicePhase(phase);
              if (errMsg !== undefined) setVoiceError(errMsg);
            },
            onParticipantsChange: (next) => setParticipants(next),
            onMicMutedChange: (m) => setMicMuted(m),
            onDisconnectedUnexpectedly: (reason) => {
              setVoicePhase('failed');
              setVoiceError(
                reason ||
                  tx('음성 통화 연결이 예기치 않게 끊어졌습니다.', 'Voice call disconnected unexpectedly.', '音声通話の接続が予期せず切断されました。'),
              );
              onToast?.(
                reason ||
                  tx('음성 통화 연결이 끊어졌습니다.', 'Voice call disconnected.', '音声通話が切断されました。'),
              );
            },
            onScreenShareTrackChange: (track, identity) => {
              setScreenShareTrack(track);
              setScreenShareIdentity(identity || null);
            },
          });
        }

        const myInfo = meRef.current;
        const localIdentity = data.identity || myInfo?.playerKey || '';
        const peerKey = call.callerKey === localIdentity ? call.calleeKey : call.callerKey;
        const peerName = call.callerKey === localIdentity ? call.calleeNickname : call.callerNickname;
        const peerAvatar =
          call.callerKey === localIdentity ? call.calleeAvatarData : call.callerAvatarData;

        voiceClientRef.current.setPeerHint(peerKey, peerName, peerAvatar);
        voiceClientRef.current.setParticipantVolume(peerKey, peerVolume);

        await voiceClientRef.current.connect({
          url: data.url,
          token: data.token,
          localIdentity,
          localName: myInfo?.nickname || tx('모험가', 'Adventurer', '冒険者'),
          localAvatarData: myInfo?.avatarData || null,
        });

        await authFetch(`/api/architalk/calls/${encodeURIComponent(call.callId)}/respond`, {
          method: 'POST',
          body: JSON.stringify({ action: 'active' }),
        }).catch(() => {});
      } catch (err) {
        joinedCallIdRef.current = null;
        const msg =
          err instanceof Error
            ? err.message
            : tx('음성 통화 연결에 실패했습니다.', 'Failed to connect voice call.', '音声通話の接続に失敗しました。');
        setVoicePhase('failed');
        setVoiceError(msg);
        onToast?.(msg);
      }
    },
    [authFetch, onToast, peerVolume],
  );

  const markConversationRead = useCallback(
    async (friendKey: string) => {
      try {
        const res = await authFetch(`/api/architalk/conversations/${encodeURIComponent(friendKey)}/read`, {
          method: 'POST',
          body: JSON.stringify({}),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { readAt?: number };
        const readAt = data.readAt || Date.now();
        setConversations((prev) =>
          prev.map((c) => (c.friendKey === friendKey ? { ...c, unreadCount: 0 } : c)),
        );
        setMessagesByFriend((prev) => {
          const list = prev[friendKey];
          if (!list) return prev;
          return {
            ...prev,
            [friendKey]: list.map((m) =>
              m.senderKey === friendKey && !m.readAt ? { ...m, readAt } : m,
            ),
          };
        });
      } catch {
        // ignore transient errors
      }
    },
    [authFetch],
  );

  const loadMessages = useCallback(
    async (friendKey: string, before?: number) => {
      setLoadingMessagesKey(friendKey);
      try {
        const qs = new URLSearchParams({ limit: '40' });
        if (before) qs.set('before', String(before));
        const res = await authFetch(
          `/api/architalk/conversations/${encodeURIComponent(friendKey)}/messages?${qs.toString()}`,
          { method: 'GET' },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          success?: boolean;
          messages?: ArchiTalkMessage[];
          hasMore?: boolean;
        };
        if (!data.success || !Array.isArray(data.messages)) return;
        setHasMoreByFriend((prev) => ({ ...prev, [friendKey]: Boolean(data.hasMore) }));
        setMessagesByFriend((prev) => {
          const existing = prev[friendKey] || [];
          if (!before) {
            const seen = new Set(data.messages!.map((m) => m.id));
            const newer = existing.filter((m) => !seen.has(m.id));
            return { ...prev, [friendKey]: [...data.messages!, ...newer] };
          }
          const seen = new Set(existing.map((m) => m.id));
          const older = data.messages!.filter((m) => !seen.has(m.id));
          return { ...prev, [friendKey]: [...older, ...existing] };
        });
      } finally {
        setLoadingMessagesKey((cur) => (cur === friendKey ? null : cur));
      }
    },
    [authFetch],
  );

  const refreshBootstrap = useCallback(async () => {
    if (!isAuthenticated || !isOnline) return;
    try {
      const res = await authFetch('/api/architalk/bootstrap', { method: 'GET' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        success?: boolean;
        livekitConfigured?: boolean;
        me?: ArchiTalkMe;
        conversations?: ArchiTalkConversation[];
        incomingFriendRequests?: ArchiTalkIncomingFriendRequest[];
        activeCall?: ArchiTalkCallRecord | null;
        incomingCalls?: ArchiTalkCallRecord[];
      };
      if (!data.success) return;
      if (typeof data.livekitConfigured === 'boolean') {
        setLivekitConfigured(data.livekitConfigured);
      }
      if (data.me) setMe(data.me);
      if (Array.isArray(data.conversations)) {
        setConversations(data.conversations);
      }

      const serverIncoming = Array.isArray(data.incomingFriendRequests)
        ? data.incomingFriendRequests
        : [];
      if (firebaseUid) {
        const cloudIncoming = await fetchIncomingCloudFriendRequests(firebaseUid);
        const merged = new Map<string, ArchiTalkIncomingFriendRequest>();
        for (const req of serverIncoming) {
          merged.set(req.playerKey, req);
        }
        for (const creq of cloudIncoming) {
          if (!merged.has(creq.fromKey)) {
            merged.set(creq.fromKey, {
              requestId: creq.id,
              cloudRequestId: creq.id,
              playerKey: creq.fromKey,
              friendCode: creq.fromCode,
              nickname: creq.fromNickname,
              avatarData: null,
              isAccountUser: true,
              requestedAt: Date.now(),
            });
          } else {
            const cur = merged.get(creq.fromKey)!;
            cur.cloudRequestId = creq.id;
          }
        }
        setIncomingFriendRequests(Array.from(merged.values()));
      } else {
        setIncomingFriendRequests(serverIncoming);
      }

      if (Array.isArray(data.incomingCalls)) {
        setIncomingCalls(data.incomingCalls);
      }
      if (data.activeCall) {
        setActiveCall(data.activeCall);
        if (data.activeCall.status === 'ringing') {
          setVoicePhase('ringing_out');
        } else if (data.activeCall.status === 'accepted' || data.activeCall.status === 'active') {
          void joinLiveKitForCall(data.activeCall);
        }
      }
    } catch {
      // ignore transient errors
    }
  }, [authFetch, firebaseUid, isAuthenticated, isOnline, joinLiveKitForCall]);

  const respondFriendRequest = useCallback(
    async (req: ArchiTalkIncomingFriendRequest, action: 'accept' | 'decline') => {
      try {
        let handled = false;
        if (req.requestId && !req.cloudRequestId) {
          const res = await authFetch('/api/friends/respond', {
            method: 'POST',
            body: JSON.stringify({ requestId: req.requestId, action }),
          });
          handled = res.ok;
        } else if (req.requestId && req.requestId.startsWith('freq_')) {
          const res = await authFetch('/api/friends/respond', {
            method: 'POST',
            body: JSON.stringify({ requestId: req.requestId, action }),
          });
          handled = res.ok;
        }

        if (firebaseUid && req.playerKey.startsWith('fb:')) {
          const fromUid = req.playerKey.slice(3);
          const cloudId = req.cloudRequestId || `${fromUid}_${firebaseUid}`;
          await respondCloudFriendRequest(
            firebaseUid,
            {
              id: cloudId,
              fromUid,
              fromKey: req.playerKey,
              fromCode: req.friendCode,
              fromNickname: req.nickname,
              toUid: firebaseUid,
              toKey: `fb:${firebaseUid}`,
              toCode: meRef.current?.friendCode || 'AP-000000',
              toNickname: meRef.current?.nickname || tx('모험가', 'Adventurer', '冒険者'),
              status: 'pending',
            },
            action,
          );
          if (action === 'accept') {
            await upsertCloudFriend(firebaseUid, {
              playerKey: req.playerKey,
              friendCode: req.friendCode,
              nickname: req.nickname,
              avatarData: req.avatarData,
            });
            await authFetch('/api/friends/sync', {
              method: 'POST',
              body: JSON.stringify({
                friends: [
                  {
                    playerKey: req.playerKey,
                    friendCode: req.friendCode,
                    nickname: req.nickname,
                    avatarData: req.avatarData,
                  },
                ],
              }),
            });
          }
          handled = true;
        } else if (firebaseUid && handled && action === 'accept' && !req.playerKey.startsWith('guest:')) {
          await upsertCloudFriend(firebaseUid, {
            playerKey: req.playerKey,
            friendCode: req.friendCode,
            nickname: req.nickname,
            avatarData: req.avatarData,
          });
        }

        if (handled) {
          onToast?.(
            action === 'accept'
              ? tx(
                  `${req.nickname}님과 친구가 되어 아키톡에 추가되었습니다.`,
                  `You are now friends with ${req.nickname} on ArchiTalk.`,
                  `${req.nickname}さんとフレンドになり、ArchiTalkに追加されました。`,
                )
              : tx('친구 요청을 거절했습니다.', 'Friend request declined.', 'フレンド申請を拒否しました。'),
          );
          await refreshBootstrap();
        }
      } catch {
        onToast?.(tx('친구 요청 처리 중 오류가 발생했습니다.', 'Failed to handle friend request.', 'フレンド申請の処理中にエラーが発生しました。'));
      }
    },
    [authFetch, firebaseUid, onToast, refreshBootstrap],
  );

  // Persistent Authenticated WebSocket Connection (/ws/architalk)
  useEffect(() => {
    if (!isAuthenticated || !isOnline) {
      wsRef.current?.close();
      wsRef.current = null;
      setWsConnected(false);
      setMe(null);
      setConversations([]);
      setIncomingFriendRequests([]);
      setIncomingCalls([]);
      setActiveCall(null);
      void disconnectVoiceClient();
      return;
    }

    let cancelled = false;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;
    let backoffMs = 1000;

    const connectWs = async () => {
      if (cancelled) return;
      try {
        const ticketRes = await authFetch('/api/architalk/ws-ticket', {
          method: 'POST',
          body: JSON.stringify({}),
        });
        if (!ticketRes.ok) {
          throw new Error('ticket_failed');
        }
        const ticketData = (await ticketRes.json()) as { ticket?: string };
        if (cancelled) return;

        const ws = new WebSocket(buildArchiTalkWsUrl(ticketData.ticket || ''));
        wsRef.current = ws;

        ws.onopen = () => {
          if (cancelled) {
            ws.close();
            return;
          }
          backoffMs = 1000;
          setWsConnected(true);
          void refreshBootstrap();
          pingTimer = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }));
            }
          }, 20_000);
        };

        ws.onmessage = (ev) => {
          let msg: Record<string, unknown>;
          try {
            msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
          } catch {
            return;
          }

          const type = msg.type;
          if (type === 'presence:update') {
            const pKey = String(msg.playerKey || '');
            const online = Boolean(msg.isOnline);
            const lastSeenAt = Number(msg.lastSeenAt || Date.now());
            setConversations((prev) =>
              prev.map((c) => (c.friendKey === pKey ? { ...c, isOnline: online, lastSeenAt } : c)),
            );
            return;
          }

          if (type === 'friends:refresh') {
            void refreshBootstrap();
            return;
          }

          if (type === 'chat:typing') {
            const fromKey = String(msg.fromKey || '');
            const isTyping = Boolean(msg.isTyping);
            if (!fromKey) return;
            setTypingByFriend((prev) => ({ ...prev, [fromKey]: isTyping }));
            if (isTyping) {
              const stamp = Date.now();
              typingExpiryRef.current[fromKey] = stamp;
              window.setTimeout(() => {
                if (typingExpiryRef.current[fromKey] === stamp) {
                  setTypingByFriend((prev) => ({ ...prev, [fromKey]: false }));
                }
              }, 3500);
            }
            return;
          }

          if (type === 'chat:read') {
            const readerKey = String(msg.readerKey || '');
            const readAt = Number(msg.readAt || Date.now());
            if (!readerKey) return;
            setMessagesByFriend((prev) => {
              const list = prev[readerKey];
              if (!list) return prev;
              return {
                ...prev,
                [readerKey]: list.map((m) =>
                  m.recipientKey === readerKey && !m.readAt ? { ...m, readAt } : m,
                ),
              };
            });
            return;
          }

          if (type === 'chat:message') {
            const friendKey = String(msg.friendKey || '');
            const incoming = msg.message as ArchiTalkMessage | undefined;
            if (!friendKey || !incoming) return;

            const isActivelyViewing =
              (windowModeRef.current === 'split' || windowModeRef.current === 'maximized') &&
              activeFriendRef.current === friendKey;
            const fromPeer = incoming.senderKey === friendKey;

            if (fromPeer) {
              setTypingByFriend((prev) => ({ ...prev, [friendKey]: false }));
            }

            setMessagesByFriend((prev) => {
              const list = prev[friendKey] || [];
              if (list.some((m) => m.id === incoming.id)) return prev;
              return { ...prev, [friendKey]: [...list, incoming] };
            });

            setConversations((prev) => {
              const exists = prev.some((c) => c.friendKey === friendKey);
              if (!exists) {
                void refreshBootstrap();
                return prev;
              }
              return prev
                .map((c) => {
                  if (c.friendKey !== friendKey) return c;
                  const nextUnread =
                    fromPeer && !isActivelyViewing && incoming.kind !== 'call_log'
                      ? c.unreadCount + 1
                      : isActivelyViewing
                        ? 0
                        : c.unreadCount;
                  return {
                    ...c,
                    lastMessageAt: incoming.createdAt,
                    lastMessagePreview: incoming.body.replace(/\n+/g, ' ').slice(0, 120),
                    lastSenderKey: incoming.senderKey,
                    unreadCount: nextUnread,
                  };
                })
                .sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
            });

            if (fromPeer && isActivelyViewing && incoming.kind !== 'call_log') {
              void markConversationRead(friendKey);
            }
            return;
          }

          if (type === 'call:incoming') {
            const call = msg.call as ArchiTalkCallRecord | undefined;
            if (!call) return;
            setIncomingCalls((prev) => {
              if (prev.some((c) => c.callId === call.callId)) return prev;
              return [call, ...prev];
            });
            onToast?.(
              tx(
                `${call.callerNickname}님에게서 아키톡 음성 통화가 걸려왔습니다.`,
                `Incoming ArchiTalk voice call from ${call.callerNickname}.`,
                `${call.callerNickname}さんからArchiTalk音声通話がかかってきました。`,
              ),
            );
            return;
          }

          if (type === 'call:updated') {
            const call = msg.call as ArchiTalkCallRecord | undefined;
            if (!call) return;

            if (call.status !== 'ringing') {
              setIncomingCalls((prev) => prev.filter((c) => c.callId !== call.callId));
            }

            const curActive = activeCallRef.current;
            const myKey = meRef.current?.playerKey;
            const involvesMe = call.callerKey === myKey || call.calleeKey === myKey;
            if (!involvesMe) return;

            if (call.status === 'ringing' && call.callerKey === myKey) {
              setActiveCall(call);
              setVoicePhase('ringing_out');
              setVoiceError(null);
            } else if (call.status === 'accepted') {
              setActiveCall(call);
              void joinLiveKitForCall(call);
            } else if (call.status === 'active') {
              setActiveCall(call);
            } else if (
              call.status === 'rejected' ||
              call.status === 'cancelled' ||
              call.status === 'ended' ||
              call.status === 'missed'
            ) {
              if (!curActive || curActive.callId === call.callId) {
                setActiveCall(null);
                setVoicePhase('idle');
                setVoiceError(null);
                void disconnectVoiceClient();

                if (call.status === 'rejected' && call.callerKey === myKey) {
                  onToast?.(
                    tx(
                      `${call.calleeNickname}님이 통화를 거절했습니다.`,
                      `${call.calleeNickname} declined the call.`,
                      `${call.calleeNickname}さんが通話を拒否しました。`,
                    ),
                  );
                } else if (call.status === 'missed' && call.callerKey === myKey) {
                  onToast?.(
                    tx(
                      `${call.calleeNickname}님이 전화를 받지 않았습니다.`,
                      `${call.calleeNickname} did not answer.`,
                      `${call.calleeNickname}さんが電話に出ませんでした。`,
                    ),
                  );
                } else if (call.status === 'ended') {
                  onToast?.(tx('음성 통화가 종료되었습니다.', 'Voice call ended.', '音声通話が終了しました。'));
                }
              }
            }
          }
        };

        ws.onclose = () => {
          if (pingTimer !== null) {
            window.clearInterval(pingTimer);
            pingTimer = null;
          }
          setWsConnected(false);
          if (!cancelled) {
            reconnectTimer = window.setTimeout(() => {
              void connectWs();
            }, backoffMs);
            backoffMs = Math.min(12_000, Math.round(backoffMs * 1.6));
          }
        };
      } catch {
        if (!cancelled) {
          reconnectTimer = window.setTimeout(() => {
            void connectWs();
          }, backoffMs);
          backoffMs = Math.min(12_000, Math.round(backoffMs * 1.6));
        }
      }
    };

    void connectWs();

    return () => {
      cancelled = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (pingTimer !== null) window.clearInterval(pingTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [
    isAuthenticated,
    isOnline,
    authFetch,
    refreshBootstrap,
    markConversationRead,
    joinLiveKitForCall,
    disconnectVoiceClient,
    onToast,
  ]);

  // Actions
  const openFromServerMenu = useCallback(() => {
    setArchiTalkAdded(true);
    try {
      localStorage.setItem(LS_ADDED_KEY, '1');
    } catch {
      // ignore
    }
    setWindowMode((cur) => (cur === 'closed' || cur === 'minimized' ? 'split' : cur));
    if (isAuthenticated && isOnline) {
      void refreshBootstrap();
    }
  }, [isAuthenticated, isOnline, refreshBootstrap]);

  const openConversationWith = useCallback(
    (friendKey: string) => {
      setArchiTalkAdded(true);
      try {
        localStorage.setItem(LS_ADDED_KEY, '1');
      } catch {
        // ignore
      }
      setActiveFriendKey(friendKey);
      setWindowMode((cur) => (cur === 'closed' || cur === 'minimized' ? 'split' : cur));
      if (isAuthenticated && isOnline) {
        void loadMessages(friendKey);
        void markConversationRead(friendKey);
      }
    },
    [isAuthenticated, isOnline, loadMessages, markConversationRead],
  );

  // When switching active friend inside ArchiTalk, fetch messages & mark read
  const selectFriend = useCallback(
    (friendKey: string) => {
      setActiveFriendKey(friendKey);
      if (isAuthenticated && isOnline) {
        void loadMessages(friendKey);
        void markConversationRead(friendKey);
      }
    },
    [isAuthenticated, isOnline, loadMessages, markConversationRead],
  );

  // When restoring from minimized/closed while a friend is active, mark unread messages read
  useEffect(() => {
    if ((windowMode === 'split' || windowMode === 'maximized') && activeFriendKey && isAuthenticated && isOnline) {
      void markConversationRead(activeFriendKey);
    }
  }, [windowMode, activeFriendKey, isAuthenticated, isOnline, markConversationRead]);

  const sendMessage = useCallback(
    async (friendKey: string, rawBody: string): Promise<boolean> => {
      if (!isAuthenticated) {
        onToast?.(tx('로그인한 계정에서만 메시지를 전송할 수 있습니다.', 'Please sign in to send messages.', 'ログイン中のアカウントでのみメッセージを送信できます。'));
        return false;
      }
      const trimmed = rawBody.trim();
      if (!trimmed) return false;
      try {
        const res = await authFetch(
          `/api/architalk/conversations/${encodeURIComponent(friendKey)}/messages`,
          {
            method: 'POST',
            body: JSON.stringify({ body: trimmed }),
          },
        );
        const data = (await res.json()) as {
          success?: boolean;
          message?: ArchiTalkMessage;
          error?: string;
        };
        if (!res.ok || !data.success || !data.message) {
          onToast?.(data.error || tx('메시지 전송에 실패했습니다.', 'Failed to send message.', 'メッセージの送信に失敗しました。'));
          return false;
        }
        const saved = data.message;
        setMessagesByFriend((prev) => {
          const list = prev[friendKey] || [];
          if (list.some((m) => m.id === saved.id)) return prev;
          return { ...prev, [friendKey]: [...list, saved] };
        });
        setConversations((prev) =>
          prev
            .map((c) =>
              c.friendKey === friendKey
                ? {
                    ...c,
                    lastMessageAt: saved.createdAt,
                    lastMessagePreview: saved.body.replace(/\n+/g, ' ').slice(0, 120),
                    lastSenderKey: saved.senderKey,
                    unreadCount: 0,
                  }
                : c,
            )
            .sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0)),
        );
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'chat:typing', friendKey, isTyping: false }));
        }
        return true;
      } catch {
        onToast?.(tx('네트워크 오류로 메시지를 보내지 못했습니다.', 'Network error while sending message.', 'ネットワークエラーによりメッセージを送信できませんでした。'));
        return false;
      }
    },
    [authFetch, isAuthenticated, onToast],
  );

  const sendTyping = useCallback((friendKey: string, isTyping: boolean) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const now = Date.now();
    if (isTyping && now - lastTypingSentRef.current < 1100) return;
    lastTypingSentRef.current = now;
    ws.send(JSON.stringify({ type: 'chat:typing', friendKey, isTyping }));
  }, []);

  const loadOlderMessages = useCallback(
    (friendKey: string) => {
      const list = messagesByFriend[friendKey] || [];
      const oldestTs = list[0]?.createdAt;
      if (!oldestTs) return;
      void loadMessages(friendKey, oldestTs);
    },
    [messagesByFriend, loadMessages],
  );

  const deleteMessage = useCallback(
    async (friendKey: string, messageId: string) => {
      try {
        const res = await authFetch(
          `/api/architalk/conversations/${encodeURIComponent(friendKey)}/messages/${encodeURIComponent(messageId)}`,
          { method: 'DELETE' },
        );
        if (res.ok) {
          setMessagesByFriend((prev) => ({
            ...prev,
            [friendKey]: (prev[friendKey] || []).filter((m) => m.id !== messageId),
          }));
        }
      } catch {
        // ignore
      }
    },
    [authFetch],
  );

  const startCall = useCallback(
    async (friendKey: string) => {
      if (!isAuthenticated) {
        onToast?.(tx('로그인한 계정에서만 음성 통화를 사용할 수 있습니다.', 'Please sign in to use voice calls.', 'ログイン中のアカウントでのみ音声通話を利用できます。'));
        return;
      }
      if (!isOnline) {
        onToast?.(tx('오프라인 상태에서는 음성 통화를 걸 수 없습니다.', 'Cannot start a voice call while offline.', 'オフライン状態では音声通話を発信できません。'));
        return;
      }
      if (activeCallRef.current) {
        onToast?.(tx('이미 다른 음성 통화가 진행 중입니다.', 'Another voice call is already in progress.', 'すでに別の音声通話が進行中です。'));
        return;
      }
      setVoiceError(null);
      try {
        const res = await authFetch('/api/architalk/calls/initiate', {
          method: 'POST',
          body: JSON.stringify({ friendKey }),
        });
        const data = (await res.json()) as {
          success?: boolean;
          call?: ArchiTalkCallRecord;
          error?: string;
        };
        if (!res.ok || !data.success || !data.call) {
          onToast?.(data.error || tx('음성 통화를 연결하지 못했습니다.', 'Failed to connect voice call.', '音声通話を接続できませんでした。'));
          return;
        }
        setActiveCall(data.call);
        setVoicePhase('ringing_out');
      } catch {
        onToast?.(tx('통화 요청 중 네트워크 오류가 발생했습니다.', 'Network error while requesting call.', '通話リクエスト中にネットワークエラーが発生しました。'));
      }
    },
    [authFetch, isAuthenticated, isOnline, onToast],
  );

  const acceptIncomingCall = useCallback(
    async (callId: string) => {
      if (activeCallRef.current) {
        onToast?.(tx('현재 통화를 종료한 뒤 다른 전화를 받을 수 있습니다.', 'End the current call before answering another.', '現在の通話を終了してから別の電話に出てください。'));
        return;
      }
      setVoiceError(null);
      try {
        const res = await authFetch(`/api/architalk/calls/${encodeURIComponent(callId)}/respond`, {
          method: 'POST',
          body: JSON.stringify({ action: 'accept' }),
        });
        const data = (await res.json()) as {
          success?: boolean;
          call?: ArchiTalkCallRecord;
          error?: string;
        };
        if (!res.ok || !data.success || !data.call) {
          setIncomingCalls((prev) => prev.filter((c) => c.callId !== callId));
          onToast?.(data.error || tx('통화를 수락하지 못했습니다.', 'Failed to accept call.', '通話に応答できませんでした。'));
          return;
        }
        setIncomingCalls([]);
        setActiveCall(data.call);
        await joinLiveKitForCall(data.call);
      } catch {
        onToast?.(tx('통화 수락 처리 중 오류가 발생했습니다.', 'Error accepting incoming call.', '通話の応答処理中にエラーが発生しました。'));
      }
    },
    [authFetch, joinLiveKitForCall, onToast],
  );

  const declineIncomingCall = useCallback(
    async (callId: string) => {
      setIncomingCalls((prev) => prev.filter((c) => c.callId !== callId));
      try {
        await authFetch(`/api/architalk/calls/${encodeURIComponent(callId)}/respond`, {
          method: 'POST',
          body: JSON.stringify({ action: 'reject' }),
        });
      } catch {
        // ignore
      }
    },
    [authFetch],
  );

  const endOrCancelCall = useCallback(async () => {
    const call = activeCallRef.current;
    setActiveCall(null);
    setVoicePhase('idle');
    setVoiceError(null);
    await disconnectVoiceClient();
    if (!call) return;
    const action = call.status === 'ringing' ? 'cancel' : 'end';
    try {
      await authFetch(`/api/architalk/calls/${encodeURIComponent(call.callId)}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
    } catch {
      // ignore
    }
  }, [authFetch, disconnectVoiceClient]);

  const toggleMicMute = useCallback(async () => {
    const client = voiceClientRef.current;
    if (!client) return;
    const nextMuted = !micMuted;
    try {
      await client.setMicMuted(nextMuted);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : tx('마이크 상태를 변경할 수 없습니다.', 'Cannot change microphone state.', 'マイクの状態を変更できません。');
      setVoiceError(msg);
      onToast?.(msg);
    }
  }, [micMuted, onToast]);

  const setPeerVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(2, vol));
    setPeerVolumeState(clamped);
    const call = activeCallRef.current;
    const myKey = meRef.current?.playerKey;
    if (call && myKey && voiceClientRef.current) {
      const peerKey = call.callerKey === myKey ? call.calleeKey : call.callerKey;
      voiceClientRef.current.setParticipantVolume(peerKey, clamped);
    }
  }, []);

  const retryVoiceConnect = useCallback(() => {
    const call = activeCallRef.current;
    if (!call) return;
    joinedCallIdRef.current = null;
    void joinLiveKitForCall(call);
  }, [joinLiveKitForCall]);

  const totalUnreadCount = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations],
  );

  return {
    archiTalkAdded,
    theme,
    setTheme,
    windowMode,
    setWindowMode,
    chatRect,
    setChatRect,
    callRect,
    setCallRect,
    me,
    livekitConfigured,
    wsConnected,
    conversations,
    incomingFriendRequests,
    activeFriendKey,
    selectFriend,
    messagesByFriend,
    hasMoreByFriend,
    loadingMessagesKey,
    typingByFriend,
    totalUnreadCount,
    activeCall,
    incomingCalls,
    voicePhase,
    voiceError,
    participants,
    micMuted,
    peerVolume,
    callElapsedSec,
    refreshBootstrap,
    respondFriendRequest,
    openFromServerMenu,
    openConversationWith,
    sendMessage,
    sendTyping,
    loadOlderMessages,
    startCall,
    acceptIncomingCall,
    declineIncomingCall,
    endOrCancelCall,
    toggleMicMute,
    setPeerVolume,
    retryVoiceConnect,
    deleteMessage,
    isScreenSharing,
    startScreenShare,
    stopScreenShare,
    screenShareTrack,
    screenShareIdentity,
    callMinimized,
    setCallMinimized,
  };
}
