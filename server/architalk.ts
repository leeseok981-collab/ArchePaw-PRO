import crypto from 'node:crypto';
import type http from 'node:http';
import type { Duplex } from 'node:stream';
import type express from 'express';
import { AccessToken, TrackSource } from 'livekit-server-sdk';
import { WebSocket, WebSocketServer } from 'ws';
import { verifyFirebaseIdToken } from './inquiries.ts';
import { migrateGuestKeyFromRequest } from './friends.ts';
import {
  getAuthenticatedNaverSession,
  getDb,
  sanitizeConsentText,
  verifyMutationCsrf,
} from './naverAuth.ts';

const ONLINE_THRESHOLD_MS = 45_000;
const WS_TICKET_TTL_MS = 30_000;
const RING_TIMEOUT_MS = 45_000;
const LIVEKIT_TOKEN_TTL = '15m';

interface ProfileRow {
  player_key: string;
  friend_code: string;
  nickname: string;
  avatar_data: string | null;
  current_room_id: string | null;
  current_world_name: string | null;
  current_game_mode: string | null;
  is_multiplayer_joinable: number;
  last_seen_at: number;
}

interface ConversationRow {
  id: string;
  user_a: string;
  user_b: string;
  created_at: number;
  last_message_at: number | null;
  last_message_preview: string | null;
  last_sender_key: string | null;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_key: string;
  recipient_key: string;
  body: string;
  kind: string;
  created_at: number;
  read_at: number | null;
}

interface CallRow {
  id: string;
  conversation_id: string;
  caller_key: string;
  callee_key: string;
  livekit_room_name: string;
  status: string;
  created_at: number;
  answered_at: number | null;
  ended_at: number | null;
  end_reason: string | null;
}

interface WsTicketEntry {
  playerKey: string;
  expiresAt: number;
}

function orderedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

function makeConversationId(userA: string, userB: string): string {
  const [a, b] = orderedPair(userA, userB);
  const digest = crypto.createHash('sha256').update(`${a}:${b}`).digest('hex').slice(0, 24);
  return `dm_${digest}`;
}

export function normalizeLiveKitUrl(raw: string | undefined): string {
  let trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  // Guard against accidental duplicate scheme (e.g. "wss://wss://example.livekit.cloud")
  trimmed = trimmed.replace(/^(wss?:\/\/)+/i, (match) => {
    return match.toLowerCase().startsWith('ws://') ? 'ws://' : 'wss://';
  });
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'wss:' && parsed.protocol !== 'ws:') return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

function resolveLiveKitConfig(): { url: string; apiKey: string; apiSecret: string } | null {
  const url = normalizeLiveKitUrl(process.env.LIVEKIT_URL);
  const apiKey = String(process.env.LIVEKIT_API_KEY || '').trim();
  const apiSecret = String(process.env.LIVEKIT_API_SECRET || '').trim();
  if (!url || !apiKey || !apiSecret) return null;
  return { url, apiKey, apiSecret };
}

function sanitizeMessageBody(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  // Strip C0/C1 control chars except \n and \t, collapse excessive newlines
  const cleaned = raw
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
    .trim();
  if (!cleaned) return '';
  return cleaned.slice(0, 2000);
}

function formatCallDurationKo(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function createSlidingRateLimiter(maxHits: number, windowMs: number) {
  const buckets = new Map<string, number[]>();
  return (key: string): boolean => {
    const now = Date.now();
    const list = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (list.length >= maxHits) {
      buckets.set(key, list);
      return false;
    }
    list.push(now);
    buckets.set(key, list);
    if (buckets.size > 4000) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey) buckets.delete(oldestKey);
    }
    return true;
  };
}

function initArchiTalkSchema(): void {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS architalk_conversations (
      id TEXT PRIMARY KEY,
      user_a TEXT NOT NULL,
      user_b TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      last_message_at INTEGER,
      last_message_preview TEXT,
      last_sender_key TEXT,
      UNIQUE(user_a, user_b),
      FOREIGN KEY (user_a) REFERENCES player_profiles(player_key) ON DELETE CASCADE,
      FOREIGN KEY (user_b) REFERENCES player_profiles(player_key) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS architalk_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      sender_key TEXT NOT NULL,
      recipient_key TEXT NOT NULL,
      body TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'text',
      created_at INTEGER NOT NULL,
      read_at INTEGER,
      FOREIGN KEY (conversation_id) REFERENCES architalk_conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS architalk_calls (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      caller_key TEXT NOT NULL,
      callee_key TEXT NOT NULL,
      livekit_room_name TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      answered_at INTEGER,
      ended_at INTEGER,
      end_reason TEXT,
      FOREIGN KEY (conversation_id) REFERENCES architalk_conversations(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_architalk_msg_conv_time
      ON architalk_messages(conversation_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_architalk_msg_unread
      ON architalk_messages(recipient_key, read_at);
    CREATE INDEX IF NOT EXISTS idx_architalk_calls_caller_status
      ON architalk_calls(caller_key, status);
    CREATE INDEX IF NOT EXISTS idx_architalk_calls_callee_status
      ON architalk_calls(callee_key, status);
  `);

  // Clean up any stale active/ringing calls left over from an unexpected restart
  const now = Date.now();
  db.prepare(
    `UPDATE architalk_calls
     SET status = 'ended', ended_at = ?, end_reason = 'server_restart'
     WHERE status IN ('ringing', 'accepted', 'active')`,
  ).run(now);
}

async function resolveStrictAuthenticatedUser(
  req: express.Request | http.IncomingMessage,
): Promise<{ playerKey: string; provider: 'naver' | 'kakao' | 'discord' | 'firebase'; fallbackNickname: string } | null> {
  const socialSess = getAuthenticatedNaverSession(req as express.Request);
  if (socialSess) {
    return {
      playerKey: `${socialSess.provider}:${socialSess.uid}`,
      provider: socialSess.provider,
      fallbackNickname: socialSess.nickname || '모험가',
    };
  }

  const authHeader = String(req.headers.authorization || '');
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (bearerToken) {
    const fbUser = await verifyFirebaseIdToken(bearerToken);
    if (fbUser) {
      return {
        playerKey: `fb:${fbUser.sub}`,
        provider: 'firebase',
        fallbackNickname: fbUser.name || fbUser.email?.split('@')[0] || '모험가',
      };
    }
  }

  return null;
}

function ensureAccountProfile(playerKey: string, fallbackNickname = '모험가'): ProfileRow {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM player_profiles WHERE player_key = ?')
    .get(playerKey) as ProfileRow | undefined;
  if (existing) return existing;

  const now = Date.now();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'AP-';
  const digest = crypto.createHash('sha256').update(playerKey).digest();
  for (let i = 0; i < 6; i++) code += alphabet[digest[i] % alphabet.length];
  let suffix = 0;
  while (db.prepare('SELECT 1 FROM player_profiles WHERE friend_code = ?').get(code)) {
    suffix++;
    const nextDigest = crypto.createHash('sha256').update(`${playerKey}:${suffix}`).digest();
    code = 'AP-';
    for (let i = 0; i < 6; i++) code += alphabet[nextDigest[i] % alphabet.length];
  }

  const nick = sanitizeConsentText(fallbackNickname, 20) || '모험가';
  db.prepare(
    `INSERT INTO player_profiles (
      player_key, friend_code, nickname, avatar_data,
      current_room_id, current_world_name, current_game_mode,
      is_multiplayer_joinable, last_seen_at, updated_at
    ) VALUES (?, ?, ?, NULL, NULL, NULL, NULL, 0, ?, ?)`,
  ).run(playerKey, code, nick, now, now);

  return db
    .prepare('SELECT * FROM player_profiles WHERE player_key = ?')
    .get(playerKey) as unknown as ProfileRow;
}

function areVerifiedAccountFriends(userA: string, userB: string): boolean {
  if (!userA || !userB || userA === userB) return false;
  if (userA.startsWith('guest:') || userB.startsWith('guest:')) return false;
  const db = getDb();
  const [a, b] = orderedPair(userA, userB);
  return Boolean(
    db.prepare('SELECT 1 FROM friendships WHERE user_a = ? AND user_b = ?').get(a, b),
  );
}

function ensureConversationRow(userA: string, userB: string): ConversationRow {
  const db = getDb();
  const [a, b] = orderedPair(userA, userB);
  const id = makeConversationId(a, b);
  const existing = db
    .prepare('SELECT * FROM architalk_conversations WHERE id = ?')
    .get(id) as ConversationRow | undefined;
  if (existing) return existing;

  const now = Date.now();
  db.prepare(
    `INSERT OR IGNORE INTO architalk_conversations (id, user_a, user_b, created_at)
     VALUES (?, ?, ?, ?)`,
  ).run(id, a, b, now);

  return db
    .prepare('SELECT * FROM architalk_conversations WHERE id = ?')
    .get(id) as unknown as ConversationRow;
}

function serializeMessage(row: MessageRow) {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderKey: row.sender_key,
    recipientKey: row.recipient_key,
    body: row.body,
    kind: row.kind === 'call_log' ? 'call_log' : 'text',
    createdAt: row.created_at,
    readAt: row.read_at,
  };
}

function serializeCall(row: CallRow) {
  const db = getDb();
  const caller = db
    .prepare('SELECT player_key, nickname, avatar_data, friend_code FROM player_profiles WHERE player_key = ?')
    .get(row.caller_key) as
    | { player_key: string; nickname: string; avatar_data: string | null; friend_code: string }
    | undefined;
  const callee = db
    .prepare('SELECT player_key, nickname, avatar_data, friend_code FROM player_profiles WHERE player_key = ?')
    .get(row.callee_key) as
    | { player_key: string; nickname: string; avatar_data: string | null; friend_code: string }
    | undefined;

  return {
    callId: row.id,
    conversationId: row.conversation_id,
    callerKey: row.caller_key,
    calleeKey: row.callee_key,
    callerNickname: caller?.nickname || '모험가',
    callerAvatarData: caller?.avatar_data || null,
    calleeNickname: callee?.nickname || '모험가',
    calleeAvatarData: callee?.avatar_data || null,
    status: row.status,
    createdAt: row.created_at,
    answeredAt: row.answered_at,
    endedAt: row.ended_at,
    endReason: row.end_reason,
  };
}

export interface ArchiTalkSetupResult {
  architalkWss: WebSocketServer;
  handleUpgrade: (req: http.IncomingMessage, socket: Duplex, head: Buffer) => void;
  notifyFriendshipChanged: (userA: string, userB: string) => void;
}

export function registerArchiTalkRoutes(app: express.Express): ArchiTalkSetupResult {
  initArchiTalkSchema();
  const db = getDb();

  const checkMsgRate = createSlidingRateLimiter(30, 10_000);
  const checkCallRate = createSlidingRateLimiter(8, 60_000);
  const checkTokenRate = createSlidingRateLimiter(12, 60_000);
  const checkTypingRate = createSlidingRateLimiter(12, 5_000);

  const wsTickets = new Map<string, WsTicketEntry>();
  const socketsByUser = new Map<string, Set<WebSocket>>();
  const ringTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const upgradePlayerByReq = new WeakMap<http.IncomingMessage, string>();

  const architalkWss = new WebSocketServer({
    noServer: true,
    maxPayload: 16 * 1024,
  });

  const isWsOnline = (playerKey: string): boolean => {
    const set = socketsByUser.get(playerKey);
    if (!set) return false;
    for (const sock of set) {
      if (sock.readyState === WebSocket.OPEN) return true;
    }
    return false;
  };

  const pushToUser = (playerKey: string, payload: Record<string, unknown>): void => {
    const set = socketsByUser.get(playerKey);
    if (!set || set.size === 0) return;
    const raw = JSON.stringify(payload);
    for (const sock of set) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(raw);
      }
    }
  };

  const broadcastPresenceToFriends = (playerKey: string, online: boolean): void => {
    const friendRows = db
      .prepare(
        `SELECT CASE WHEN user_a = ? THEN user_b ELSE user_a END AS friend_key
         FROM friendships
         WHERE user_a = ? OR user_b = ?`,
      )
      .all(playerKey, playerKey, playerKey) as Array<{ friend_key: string }>;

    const lastSeenAt = Date.now();
    for (const row of friendRows) {
      pushToUser(row.friend_key, {
        type: 'presence:update',
        playerKey,
        isOnline: online,
        lastSeenAt,
      });
    }
  };

  const appendCallLogMessage = (
    callerKey: string,
    calleeKey: string,
    body: string,
    createdAt: number,
  ) => {
    const conv = ensureConversationRow(callerKey, calleeKey);
    const msgId = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
    db.prepare(
      `INSERT INTO architalk_messages (
        id, conversation_id, sender_key, recipient_key, body, kind, created_at, read_at
      ) VALUES (?, ?, ?, ?, ?, 'call_log', ?, ?)`,
    ).run(msgId, conv.id, callerKey, calleeKey, body, createdAt, createdAt);

    db.prepare(
      `UPDATE architalk_conversations
       SET last_message_at = ?, last_message_preview = ?, last_sender_key = ?
       WHERE id = ?`,
    ).run(createdAt, body.slice(0, 120), callerKey, conv.id);

    const row = db
      .prepare('SELECT * FROM architalk_messages WHERE id = ?')
      .get(msgId) as unknown as MessageRow;
    const serialized = serializeMessage(row);

    pushToUser(callerKey, {
      type: 'chat:message',
      conversationId: conv.id,
      friendKey: calleeKey,
      message: serialized,
    });
    pushToUser(calleeKey, {
      type: 'chat:message',
      conversationId: conv.id,
      friendKey: callerKey,
      message: serialized,
    });
  };

  const clearRingTimer = (callId: string) => {
    const t = ringTimers.get(callId);
    if (t) {
      clearTimeout(t);
      ringTimers.delete(callId);
    }
  };

  const scheduleRingTimeout = (callId: string) => {
    clearRingTimer(callId);
    const timer = setTimeout(() => {
      ringTimers.delete(callId);
      const row = db
        .prepare('SELECT * FROM architalk_calls WHERE id = ?')
        .get(callId) as CallRow | undefined;
      if (!row || row.status !== 'ringing') return;

      const now = Date.now();
      db.prepare(
        `UPDATE architalk_calls
         SET status = 'missed', ended_at = ?, end_reason = 'timeout'
         WHERE id = ? AND status = 'ringing'`,
      ).run(now, callId);

      const updated = db
        .prepare('SELECT * FROM architalk_calls WHERE id = ?')
        .get(callId) as unknown as CallRow;
      const payload = serializeCall(updated);
      pushToUser(updated.caller_key, { type: 'call:updated', call: payload });
      pushToUser(updated.callee_key, { type: 'call:updated', call: payload });
      appendCallLogMessage(updated.caller_key, updated.callee_key, '부재중 음성 통화', now);
    }, RING_TIMEOUT_MS);
    ringTimers.set(callId, timer);
  };

  // Heartbeat for ArchiTalk WebSocket connections
  const wsAliveMap = new WeakMap<WebSocket, boolean>();
  const wsPingInterval = setInterval(() => {
    for (const sock of architalkWss.clients) {
      if (wsAliveMap.get(sock) === false) {
        sock.terminate();
        continue;
      }
      wsAliveMap.set(sock, false);
      sock.ping();
    }
    const now = Date.now();
    for (const [ticket, entry] of wsTickets) {
      if (entry.expiresAt <= now) wsTickets.delete(ticket);
    }
  }, 15_000);
  architalkWss.on('close', () => clearInterval(wsPingInterval));

  architalkWss.on('connection', (ws: WebSocket, req: http.IncomingMessage) => {
    const authPlayerKey = upgradePlayerByReq.get(req) || '';
    if (!authPlayerKey) {
      ws.close(1008, 'Unauthorized');
      return;
    }
    upgradePlayerByReq.delete(req);

    wsAliveMap.set(ws, true);
    ws.on('pong', () => wsAliveMap.set(ws, true));

    const wasOnline = isWsOnline(authPlayerKey);
    let set = socketsByUser.get(authPlayerKey);
    if (!set) {
      set = new Set<WebSocket>();
      socketsByUser.set(authPlayerKey, set);
    }
    set.add(ws);

    db.prepare('UPDATE player_profiles SET last_seen_at = ? WHERE player_key = ?').run(
      Date.now(),
      authPlayerKey,
    );

    if (!wasOnline) {
      broadcastPresenceToFriends(authPlayerKey, true);
    }

    ws.send(JSON.stringify({ type: 'architalk:ready', playerKey: authPlayerKey }));

    ws.on('message', (rawBuf: Buffer | ArrayBuffer | Buffer[]) => {
      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(rawBuf.toString('utf8'));
        if (!parsed || typeof parsed !== 'object') return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'ping') {
        db.prepare('UPDATE player_profiles SET last_seen_at = ? WHERE player_key = ?').run(
          Date.now(),
          authPlayerKey,
        );
        ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
        return;
      }

      if (msg.type === 'chat:typing') {
        if (!checkTypingRate(authPlayerKey)) return;
        const friendKey = typeof msg.friendKey === 'string' ? msg.friendKey.trim().slice(0, 80) : '';
        if (!friendKey || !areVerifiedAccountFriends(authPlayerKey, friendKey)) return;
        pushToUser(friendKey, {
          type: 'chat:typing',
          fromKey: authPlayerKey,
          isTyping: Boolean(msg.isTyping),
          ts: Date.now(),
        });
      }
    });

    ws.on('close', () => {
      const bucket = socketsByUser.get(authPlayerKey);
      if (bucket) {
        bucket.delete(ws);
        if (bucket.size === 0) {
          socketsByUser.delete(authPlayerKey);
          broadcastPresenceToFriends(authPlayerKey, false);
        }
      }
    });
  });

  // 1. Issue short-lived single-use WebSocket ticket for authenticated users
  app.post('/api/architalk/ws-ticket', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveStrictAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({
        success: false,
        error: '아키톡은 로그인한 계정에서만 이용할 수 있습니다.',
      });
      return;
    }

    ensureAccountProfile(caller.playerKey, caller.fallbackNickname);
    migrateGuestKeyFromRequest(req, caller.playerKey, (a, b) => {
      pushToUser(a, { type: 'friends:refresh', peerKey: b });
      pushToUser(b, { type: 'friends:refresh', peerKey: a });
    });
    const ticket = crypto.randomBytes(24).toString('base64url');
    wsTickets.set(ticket, {
      playerKey: caller.playerKey,
      expiresAt: Date.now() + WS_TICKET_TTL_MS,
    });
    res.json({ success: true, ticket, expiresInMs: WS_TICKET_TTL_MS });
  });

  // 2. Bootstrap ArchiTalk: my profile, friend conversations with unread counts & active/incoming calls
  app.get('/api/architalk/bootstrap', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const caller = await resolveStrictAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({
        success: false,
        error: '아키톡은 로그인한 계정에서만 이용할 수 있습니다.',
      });
      return;
    }

    const me = ensureAccountProfile(caller.playerKey, caller.fallbackNickname);
    migrateGuestKeyFromRequest(req, caller.playerKey, (a, b) => {
      pushToUser(a, { type: 'friends:refresh', peerKey: b });
      pushToUser(b, { type: 'friends:refresh', peerKey: a });
    });
    const now = Date.now();

    const friendRows = db
      .prepare(
        `SELECT p.*
         FROM friendships f
         JOIN player_profiles p
           ON p.player_key = CASE WHEN f.user_a = ? THEN f.user_b ELSE f.user_a END
         WHERE (f.user_a = ? OR f.user_b = ?)
           AND p.player_key NOT LIKE 'guest:%'`,
      )
      .all(caller.playerKey, caller.playerKey, caller.playerKey) as unknown as ProfileRow[];

    const incomingFriendReqRows = db
      .prepare(
        `SELECT r.id AS request_id, r.created_at AS requested_at, p.*
         FROM friend_requests r
         JOIN player_profiles p ON p.player_key = r.from_key
         WHERE r.to_key = ?
         ORDER BY r.created_at DESC`,
      )
      .all(caller.playerKey) as unknown as Array<
      ProfileRow & { request_id: string; requested_at: number }
    >;

    const unreadRows = db
      .prepare(
        `SELECT sender_key, COUNT(*) AS cnt
         FROM architalk_messages
         WHERE recipient_key = ? AND read_at IS NULL
         GROUP BY sender_key`,
      )
      .all(caller.playerKey) as Array<{ sender_key: string; cnt: number }>;
    const unreadBySender = new Map<string, number>();
    for (const r of unreadRows) {
      unreadBySender.set(r.sender_key, Number(r.cnt || 0));
    }

    const conversations = friendRows
      .map((fr) => {
        const [a, b] = orderedPair(caller.playerKey, fr.player_key);
        const convId = makeConversationId(a, b);
        const conv = db
          .prepare('SELECT * FROM architalk_conversations WHERE id = ?')
          .get(convId) as ConversationRow | undefined;
        const online =
          isWsOnline(fr.player_key) || now - fr.last_seen_at <= ONLINE_THRESHOLD_MS;

        return {
          conversationId: convId,
          friendKey: fr.player_key,
          friendCode: fr.friend_code,
          nickname: fr.nickname,
          avatarData: fr.avatar_data,
          isOnline: online,
          lastSeenAt: fr.last_seen_at,
          currentWorldName: online && fr.is_multiplayer_joinable ? fr.current_world_name : null,
          currentRoomId: online && fr.is_multiplayer_joinable ? fr.current_room_id : null,
          lastMessageAt: conv?.last_message_at || null,
          lastMessagePreview: conv?.last_message_preview || null,
          lastSenderKey: conv?.last_sender_key || null,
          unreadCount: unreadBySender.get(fr.player_key) || 0,
        };
      })
      .sort((a, b) => {
        const ta = a.lastMessageAt || 0;
        const tb = b.lastMessageAt || 0;
        if (tb !== ta) return tb - ta;
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        return a.nickname.localeCompare(b.nickname, 'ko');
      });

    const activeCallRow = db
      .prepare(
        `SELECT * FROM architalk_calls
         WHERE (caller_key = ? OR callee_key = ?)
           AND status IN ('accepted', 'active')
         ORDER BY created_at DESC LIMIT 1`,
      )
      .get(caller.playerKey, caller.playerKey) as CallRow | undefined;

    const outgoingRingRow = db
      .prepare(
        `SELECT * FROM architalk_calls
         WHERE caller_key = ? AND status = 'ringing'
         ORDER BY created_at DESC LIMIT 1`,
      )
      .get(caller.playerKey) as CallRow | undefined;

    const incomingRingRows = db
      .prepare(
        `SELECT * FROM architalk_calls
         WHERE callee_key = ? AND status = 'ringing'
         ORDER BY created_at DESC`,
      )
      .all(caller.playerKey) as unknown as CallRow[];

    res.json({
      success: true,
      livekitConfigured: Boolean(resolveLiveKitConfig()),
      me: {
        playerKey: me.player_key,
        friendCode: me.friend_code,
        nickname: me.nickname,
        avatarData: me.avatar_data,
      },
      conversations,
      incomingFriendRequests: incomingFriendReqRows.map((r) => ({
        requestId: r.request_id,
        playerKey: r.player_key,
        friendCode: r.friend_code,
        nickname: r.nickname,
        avatarData: r.avatar_data,
        isAccountUser: !r.player_key.startsWith('guest:'),
        requestedAt: r.requested_at,
      })),
      activeCall: activeCallRow
        ? serializeCall(activeCallRow)
        : outgoingRingRow
          ? serializeCall(outgoingRingRow)
          : null,
      incomingCalls: incomingRingRows.map(serializeCall),
    });
  });

  // 3. Load paginated DM messages with a verified friend
  app.get('/api/architalk/conversations/:friendKey/messages', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const caller = await resolveStrictAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }

    const friendKey = decodeURIComponent(String(req.params.friendKey || '')).trim().slice(0, 80);
    if (!areVerifiedAccountFriends(caller.playerKey, friendKey)) {
      res.status(403).json({
        success: false,
        error: '친구로 등록된 계정과만 대화할 수 있습니다.',
      });
      return;
    }

    const conv = ensureConversationRow(caller.playerKey, friendKey);
    const limitRaw = Number(req.query.limit || 40);
    const limit = Math.max(1, Math.min(100, Number.isFinite(limitRaw) ? Math.floor(limitRaw) : 40));
    const beforeRaw = Number(req.query.before || 0);
    const hasBefore = Number.isFinite(beforeRaw) && beforeRaw > 0;

    const rows = (
      hasBefore
        ? db
            .prepare(
              `SELECT * FROM architalk_messages
               WHERE conversation_id = ? AND created_at < ?
               ORDER BY created_at DESC
               LIMIT ?`,
            )
            .all(conv.id, beforeRaw, limit + 1)
        : db
            .prepare(
              `SELECT * FROM architalk_messages
               WHERE conversation_id = ?
               ORDER BY created_at DESC
               LIMIT ?`,
            )
            .all(conv.id, limit + 1)
    ) as unknown as MessageRow[];

    const hasMore = rows.length > limit;
    const sliced = rows.slice(0, limit).reverse();

    res.json({
      success: true,
      conversationId: conv.id,
      messages: sliced.map(serializeMessage),
      hasMore,
    });
  });

  // 4. Send a DM to a verified friend
  app.post('/api/architalk/conversations/:friendKey/messages', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveStrictAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }
    if (!checkMsgRate(caller.playerKey)) {
      res.status(429).json({
        success: false,
        error: '메시지 전송 속도가 너무 빠릅니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    }

    const friendKey = decodeURIComponent(String(req.params.friendKey || '')).trim().slice(0, 80);
    if (!areVerifiedAccountFriends(caller.playerKey, friendKey)) {
      res.status(403).json({
        success: false,
        error: '친구가 아닌 사용자에게는 메시지를 보낼 수 없습니다.',
      });
      return;
    }

    const bodyText = sanitizeMessageBody((req.body as Record<string, unknown> | undefined)?.body);
    if (!bodyText) {
      res.status(400).json({ success: false, error: '메시지 내용을 입력해 주세요.' });
      return;
    }

    ensureAccountProfile(caller.playerKey, caller.fallbackNickname);
    const conv = ensureConversationRow(caller.playerKey, friendKey);
    const now = Date.now();
    const msgId = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
    const preview = bodyText.replace(/\n+/g, ' ').slice(0, 120);

    db.prepare(
      `INSERT INTO architalk_messages (
        id, conversation_id, sender_key, recipient_key, body, kind, created_at, read_at
      ) VALUES (?, ?, ?, ?, ?, 'text', ?, NULL)`,
    ).run(msgId, conv.id, caller.playerKey, friendKey, bodyText, now);

    db.prepare(
      `UPDATE architalk_conversations
       SET last_message_at = ?, last_message_preview = ?, last_sender_key = ?
       WHERE id = ?`,
    ).run(now, preview, caller.playerKey, conv.id);

    const row = db
      .prepare('SELECT * FROM architalk_messages WHERE id = ?')
      .get(msgId) as unknown as MessageRow;
    const serialized = serializeMessage(row);

    pushToUser(caller.playerKey, {
      type: 'chat:message',
      conversationId: conv.id,
      friendKey,
      message: serialized,
    });
    pushToUser(friendKey, {
      type: 'chat:message',
      conversationId: conv.id,
      friendKey: caller.playerKey,
      message: serialized,
    });

    res.json({ success: true, message: serialized });
  });

  // Delete sent message
  app.delete('/api/architalk/conversations/:friendKey/messages/:messageId', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveStrictAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }
    const messageId = decodeURIComponent(String(req.params.messageId || '')).trim();
    if (!messageId) {
      res.status(400).json({ success: false, error: '메시지 ID가 필요합니다.' });
      return;
    }
    const msg = db.prepare('SELECT * FROM architalk_messages WHERE id = ?').get(messageId) as unknown as MessageRow | undefined;
    if (!msg || msg.sender_key !== caller.playerKey) {
      res.status(404).json({ success: false, error: '삭제할 수 없거나 존재하지 않는 메시지입니다.' });
      return;
    }
    db.prepare('DELETE FROM architalk_messages WHERE id = ?').run(messageId);

    const latest = db.prepare('SELECT * FROM architalk_messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 1').get(msg.conversation_id) as unknown as MessageRow | undefined;
    if (latest) {
      db.prepare('UPDATE architalk_conversations SET last_message_at = ?, last_message_preview = ?, last_sender_key = ? WHERE id = ?')
        .run(latest.created_at, latest.body.replace(/\\n+/g, ' ').slice(0, 120), latest.sender_key, msg.conversation_id);
    } else {
      db.prepare('UPDATE architalk_conversations SET last_message_at = NULL, last_message_preview = NULL, last_sender_key = NULL WHERE id = ?')
        .run(msg.conversation_id);
    }

    res.json({ success: true, messageId });
  });

  // 5. Mark messages from a friend as read
  app.post('/api/architalk/conversations/:friendKey/read', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveStrictAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }

    const friendKey = decodeURIComponent(String(req.params.friendKey || '')).trim().slice(0, 80);
    if (!areVerifiedAccountFriends(caller.playerKey, friendKey)) {
      res.status(403).json({ success: false, error: '친구 관계를 확인할 수 없습니다.' });
      return;
    }

    const conv = ensureConversationRow(caller.playerKey, friendKey);
    const now = Date.now();
    const result = db
      .prepare(
        `UPDATE architalk_messages
         SET read_at = ?
         WHERE conversation_id = ?
           AND sender_key = ?
           AND recipient_key = ?
           AND read_at IS NULL`,
      )
      .run(now, conv.id, friendKey, caller.playerKey);

    if (Number(result.changes || 0) > 0) {
      pushToUser(friendKey, {
        type: 'chat:read',
        conversationId: conv.id,
        readerKey: caller.playerKey,
        readAt: now,
      });
    }

    res.json({ success: true, updated: Number(result.changes || 0), readAt: now });
  });

  // 6. Initiate 1:1 Voice Call (Signaling — LiveKit room only joined after accept)
  app.post('/api/architalk/calls/initiate', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveStrictAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }
    if (!checkCallRate(caller.playerKey)) {
      res.status(429).json({
        success: false,
        error: '통화 요청 횟수가 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const calleeKey = typeof body.friendKey === 'string' ? body.friendKey.trim().slice(0, 80) : '';
    if (!areVerifiedAccountFriends(caller.playerKey, calleeKey)) {
      res.status(403).json({
        success: false,
        error: '친구로 등록된 사용자에게만 음성 통화를 걸 수 있습니다.',
      });
      return;
    }

    if (!resolveLiveKitConfig()) {
      res.status(503).json({
        success: false,
        code: 'LIVEKIT_NOT_CONFIGURED',
        error: 'LiveKit 음성 서버 설정이 아직 완료되지 않았습니다.',
      });
      return;
    }

    // Prevent caller from starting duplicate call while already ringing/in call
    const callerBusy = db
      .prepare(
        `SELECT * FROM architalk_calls
         WHERE (caller_key = ? OR callee_key = ?)
           AND status IN ('accepted', 'active')
         LIMIT 1`,
      )
      .get(caller.playerKey, caller.playerKey) as CallRow | undefined;
    if (callerBusy) {
      res.status(409).json({
        success: false,
        code: 'CALLER_BUSY',
        error: '현재 진행 중인 통화를 종료한 뒤 새 통화를 걸어 주세요.',
      });
      return;
    }

    const callerOutgoingRing = db
      .prepare(
        `SELECT * FROM architalk_calls WHERE caller_key = ? AND status = 'ringing' LIMIT 1`,
      )
      .get(caller.playerKey) as CallRow | undefined;
    if (callerOutgoingRing) {
      res.status(409).json({
        success: false,
        code: 'ALREADY_RINGING',
        error: '이미 다른 친구에게 발신 중입니다.',
      });
      return;
    }

    // Prevent duplicate call interruption if callee is already in an active call
    const calleeActive = db
      .prepare(
        `SELECT * FROM architalk_calls
         WHERE (caller_key = ? OR callee_key = ?)
           AND status IN ('accepted', 'active')
         LIMIT 1`,
      )
      .get(calleeKey, calleeKey) as CallRow | undefined;
    if (calleeActive) {
      res.status(409).json({
        success: false,
        code: 'CALLEE_BUSY',
        error: '상대방이 현재 다른 음성 통화 중입니다.',
      });
      return;
    }

    // Avoid duplicate ringing from exact same caller->callee pair
    const existingSameRing = db
      .prepare(
        `SELECT * FROM architalk_calls
         WHERE caller_key = ? AND callee_key = ? AND status = 'ringing'
         LIMIT 1`,
      )
      .get(caller.playerKey, calleeKey) as CallRow | undefined;
    if (existingSameRing) {
      res.json({ success: true, call: serializeCall(existingSameRing) });
      return;
    }

    ensureAccountProfile(caller.playerKey, caller.fallbackNickname);
    const conv = ensureConversationRow(caller.playerKey, calleeKey);
    const callId = `call_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
    const roomName = `atcall_${crypto.randomUUID().replace(/-/g, '')}`;
    const now = Date.now();

    db.prepare(
      `INSERT INTO architalk_calls (
        id, conversation_id, caller_key, callee_key, livekit_room_name, status, created_at
      ) VALUES (?, ?, ?, ?, ?, 'ringing', ?)`,
    ).run(callId, conv.id, caller.playerKey, calleeKey, roomName, now);

    const callRow = db
      .prepare('SELECT * FROM architalk_calls WHERE id = ?')
      .get(callId) as unknown as CallRow;
    const serialized = serializeCall(callRow);

    scheduleRingTimeout(callId);
    pushToUser(calleeKey, { type: 'call:incoming', call: serialized });
    pushToUser(caller.playerKey, { type: 'call:updated', call: serialized });

    res.json({ success: true, call: serialized });
  });

  // 7. Respond / Transition Voice Call (accept | reject | cancel | active | end)
  app.post('/api/architalk/calls/:callId/respond', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveStrictAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }

    const callId = String(req.params.callId || '').trim().slice(0, 48);
    const row = db
      .prepare('SELECT * FROM architalk_calls WHERE id = ?')
      .get(callId) as CallRow | undefined;

    if (!row) {
      res.status(404).json({ success: false, error: '통화 정보를 찾을 수 없습니다.' });
      return;
    }
    if (row.caller_key !== caller.playerKey && row.callee_key !== caller.playerKey) {
      res.status(403).json({ success: false, error: '이 통화에 대한 권한이 없습니다.' });
      return;
    }

    const actionRaw = (req.body as Record<string, unknown> | undefined)?.action;
    const action = typeof actionRaw === 'string' ? actionRaw.trim() : '';
    const now = Date.now();

    if (action === 'accept') {
      if (row.callee_key !== caller.playerKey) {
        res.status(403).json({ success: false, error: '수신자만 통화를 수락할 수 있습니다.' });
        return;
      }
      if (row.status !== 'ringing') {
        res.status(409).json({ success: false, error: '이미 종료되었거나 응답된 통화입니다.' });
        return;
      }
      // Guard against accepting while already in another active call
      const alreadyInCall = db
        .prepare(
          `SELECT id FROM architalk_calls
           WHERE id != ? AND (caller_key = ? OR callee_key = ?) AND status IN ('accepted', 'active')
           LIMIT 1`,
        )
        .get(row.id, caller.playerKey, caller.playerKey) as { id: string } | undefined;
      if (alreadyInCall) {
        res.status(409).json({
          success: false,
          error: '이미 다른 통화에 연결되어 있어 수락할 수 없습니다.',
        });
        return;
      }

      clearRingTimer(row.id);
      db.prepare(
        `UPDATE architalk_calls SET status = 'accepted', answered_at = ? WHERE id = ?`,
      ).run(now, row.id);

      // Reject any other concurrent ringing calls to/from either party so duplicate calls never happen
      const otherRings = db
        .prepare(
          `SELECT * FROM architalk_calls
           WHERE id != ?
             AND status = 'ringing'
             AND (caller_key IN (?, ?) OR callee_key IN (?, ?))`,
        )
        .all(row.id, row.caller_key, row.callee_key, row.caller_key, row.callee_key) as unknown as CallRow[];

      for (const other of otherRings) {
        clearRingTimer(other.id);
        db.prepare(
          `UPDATE architalk_calls SET status = 'rejected', ended_at = ?, end_reason = 'busy_elsewhere' WHERE id = ?`,
        ).run(now, other.id);
        const rejectedRow = db
          .prepare('SELECT * FROM architalk_calls WHERE id = ?')
          .get(other.id) as unknown as CallRow;
        const rejectedPayload = serializeCall(rejectedRow);
        pushToUser(other.caller_key, { type: 'call:updated', call: rejectedPayload });
        pushToUser(other.callee_key, { type: 'call:updated', call: rejectedPayload });
      }
    } else if (action === 'reject') {
      if (row.callee_key !== caller.playerKey) {
        res.status(403).json({ success: false, error: '수신자만 거절할 수 있습니다.' });
        return;
      }
      if (row.status !== 'ringing') {
        res.json({ success: true, call: serializeCall(row) });
        return;
      }
      clearRingTimer(row.id);
      db.prepare(
        `UPDATE architalk_calls SET status = 'rejected', ended_at = ?, end_reason = 'declined' WHERE id = ?`,
      ).run(now, row.id);
      appendCallLogMessage(row.caller_key, row.callee_key, '거절된 음성 통화', now);
    } else if (action === 'cancel') {
      if (row.caller_key !== caller.playerKey) {
        res.status(403).json({ success: false, error: '발신자만 통화를 취소할 수 있습니다.' });
        return;
      }
      if (row.status !== 'ringing') {
        res.json({ success: true, call: serializeCall(row) });
        return;
      }
      clearRingTimer(row.id);
      db.prepare(
        `UPDATE architalk_calls SET status = 'cancelled', ended_at = ?, end_reason = 'cancelled' WHERE id = ?`,
      ).run(now, row.id);
      appendCallLogMessage(row.caller_key, row.callee_key, '취소된 음성 통화', now);
    } else if (action === 'active') {
      if (row.status === 'accepted') {
        db.prepare(
          `UPDATE architalk_calls SET status = 'active', answered_at = COALESCE(answered_at, ?) WHERE id = ?`,
        ).run(now, row.id);
      }
    } else if (action === 'end') {
      clearRingTimer(row.id);
      if (row.status === 'ringing') {
        const nextStatus = row.caller_key === caller.playerKey ? 'cancelled' : 'rejected';
        db.prepare(
          `UPDATE architalk_calls SET status = ?, ended_at = ?, end_reason = 'ended' WHERE id = ?`,
        ).run(nextStatus, now, row.id);
        appendCallLogMessage(
          row.caller_key,
          row.callee_key,
          nextStatus === 'cancelled' ? '취소된 음성 통화' : '거절된 음성 통화',
          now,
        );
      } else if (row.status === 'accepted' || row.status === 'active') {
        db.prepare(
          `UPDATE architalk_calls SET status = 'ended', ended_at = ?, end_reason = 'hangup' WHERE id = ?`,
        ).run(now, row.id);
        const dur = row.answered_at ? formatCallDurationKo(now - row.answered_at) : '00:00';
        appendCallLogMessage(row.caller_key, row.callee_key, `음성 통화 종료 · ${dur}`, now);
      }
    } else {
      res.status(400).json({ success: false, error: '지원하지 않는 통화 동작입니다.' });
      return;
    }

    const updated = db
      .prepare('SELECT * FROM architalk_calls WHERE id = ?')
      .get(row.id) as unknown as CallRow;
    const payload = serializeCall(updated);
    pushToUser(updated.caller_key, { type: 'call:updated', call: payload });
    pushToUser(updated.callee_key, { type: 'call:updated', call: payload });

    res.json({ success: true, call: payload });
  });

  // 8. Mint Server-Side LiveKit AccessToken ONLY for verified call participants after acceptance
  app.post('/api/livekit/token', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveStrictAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({
        success: false,
        error: '로그인한 사용자만 음성 통화 토큰을 발급받을 수 있습니다.',
      });
      return;
    }
    if (!checkTokenRate(caller.playerKey)) {
      res.status(429).json({
        success: false,
        error: '음성 서버 인증 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const callId = typeof body.callId === 'string' ? body.callId.trim().slice(0, 48) : '';
    if (!callId) {
      res.status(400).json({ success: false, error: '통화 식별자(callId)가 필요합니다.' });
      return;
    }

    const call = db
      .prepare('SELECT * FROM architalk_calls WHERE id = ?')
      .get(callId) as CallRow | undefined;
    if (!call) {
      res.status(404).json({ success: false, error: '유효하지 않은 통화입니다.' });
      return;
    }

    // Strict participant verification (anti-spoofing & arbitrary room access prevention)
    if (call.caller_key !== caller.playerKey && call.callee_key !== caller.playerKey) {
      res.status(403).json({ success: false, error: '허용되지 않은 음성 통화방입니다.' });
      return;
    }

    // Strict state verification: only accepted or active calls can join LiveKit room
    if (call.status !== 'accepted' && call.status !== 'active') {
      res.status(409).json({
        success: false,
        error: '상대방이 통화를 수락한 상태에서만 음성방에 입장할 수 있습니다.',
      });
      return;
    }

    if (!areVerifiedAccountFriends(call.caller_key, call.callee_key)) {
      res.status(403).json({
        success: false,
        error: '친구 관계가 확인되지 않아 통화방에 입장할 수 없습니다.',
      });
      return;
    }

    const lkConfig = resolveLiveKitConfig();
    if (!lkConfig) {
      res.status(503).json({
        success: false,
        code: 'LIVEKIT_NOT_CONFIGURED',
        error: 'LiveKit 서버 환경 변수(LIVEKIT_URL / KEY / SECRET)가 설정되지 않았습니다.',
      });
      return;
    }

    const myProfile = ensureAccountProfile(caller.playerKey, caller.fallbackNickname);
    const token = new AccessToken(lkConfig.apiKey, lkConfig.apiSecret, {
      identity: caller.playerKey,
      name: myProfile.nickname,
      ttl: LIVEKIT_TOKEN_TTL,
    });
    token.addGrant({
      roomJoin: true,
      room: call.livekit_room_name,
      canPublish: true,
      canSubscribe: true,
      canPublishSources: [
        TrackSource.MICROPHONE,
        TrackSource.SCREEN_SHARE,
        TrackSource.SCREEN_SHARE_AUDIO,
      ],
      canPublishData: true,
    });

    const jwt = await token.toJwt();
    res.json({
      success: true,
      url: lkConfig.url,
      token: jwt,
      roomName: call.livekit_room_name,
      callId: call.id,
      identity: caller.playerKey,
    });
  });

  const handleUpgrade = (req: http.IncomingMessage, socket: Duplex, head: Buffer) => {
    void (async () => {
      try {
        const parsedUrl = new URL(req.url || '/ws/architalk', 'http://localhost');
        const ticket = String(parsedUrl.searchParams.get('ticket') || '').trim();
        let authPlayerKey: string | null = null;

        if (ticket) {
          const entry = wsTickets.get(ticket);
          if (entry && entry.expiresAt > Date.now()) {
            wsTickets.delete(ticket); // single-use
            authPlayerKey = entry.playerKey;
          }
        }

        if (!authPlayerKey) {
          const caller = await resolveStrictAuthenticatedUser(req);
          if (caller) {
            ensureAccountProfile(caller.playerKey, caller.fallbackNickname);
            authPlayerKey = caller.playerKey;
          }
        }

        if (!authPlayerKey) {
          socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
          socket.destroy();
          return;
        }

        const verifiedKey = authPlayerKey;
        upgradePlayerByReq.set(req, verifiedKey);
        architalkWss.handleUpgrade(req, socket, head, (ws) => {
          architalkWss.emit('connection', ws, req);
        });
      } catch {
        socket.destroy();
      }
    })();
  };

  const notifyFriendshipChanged = (userA: string, userB: string) => {
    pushToUser(userA, { type: 'friends:refresh', peerKey: userB });
    pushToUser(userB, { type: 'friends:refresh', peerKey: userA });
  };

  return {
    architalkWss,
    handleUpgrade,
    notifyFriendshipChanged,
  };
}
