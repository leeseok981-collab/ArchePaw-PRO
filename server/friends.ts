import crypto from 'node:crypto';
import type express from 'express';
import { verifyFirebaseIdToken } from './inquiries.ts';
import {
  getAuthenticatedNaverSession,
  getDb,
  sanitizeConsentText,
  verifyMutationCsrf,
} from './naverAuth.ts';

const ONLINE_THRESHOLD_MS = 45_000;
const ROOM_ID_RE = /^[a-zA-Z0-9_-]{3,28}$/;
const GUEST_KEY_RE = /^guest:[a-zA-Z0-9_-]{8,48}$/;
const ACCOUNT_KEY_RE = /^(fb|naver|kakao|discord):[a-zA-Z0-9_-]{4,64}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function initFriendsSchema(): void {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS player_profiles (
      player_key TEXT PRIMARY KEY,
      friend_code TEXT UNIQUE NOT NULL,
      nickname TEXT NOT NULL,
      avatar_data TEXT,
      current_room_id TEXT,
      current_world_name TEXT,
      current_game_mode TEXT,
      is_multiplayer_joinable INTEGER NOT NULL DEFAULT 0,
      last_seen_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS friend_requests (
      id TEXT PRIMARY KEY,
      from_key TEXT NOT NULL,
      to_key TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE(from_key, to_key),
      FOREIGN KEY (from_key) REFERENCES player_profiles(player_key) ON DELETE CASCADE,
      FOREIGN KEY (to_key) REFERENCES player_profiles(player_key) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS friendships (
      user_a TEXT NOT NULL,
      user_b TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (user_a, user_b),
      FOREIGN KEY (user_a) REFERENCES player_profiles(player_key) ON DELETE CASCADE,
      FOREIGN KEY (user_b) REFERENCES player_profiles(player_key) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_player_profiles_nickname ON player_profiles(nickname);
    CREATE INDEX IF NOT EXISTS idx_player_profiles_last_seen ON player_profiles(last_seen_at DESC);
    CREATE INDEX IF NOT EXISTS idx_friend_requests_to ON friend_requests(to_key);
  `);
}

function generateFriendCode(seed: string): string {
  const hash = crypto.createHash('sha256').update(seed).digest();
  let code = 'AP-';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[hash[i] % CODE_ALPHABET.length];
  }
  return code;
}

function orderedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

function sanitizeAvatarData(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;
  if (trimmed.startsWith('https://')) return trimmed;
  if (/^preset:[a-zA-Z0-9_-]{1,32}$/.test(trimmed)) return trimmed;
  return null;
}

async function resolveCallerPlayerKey(
  req: express.Request,
): Promise<{ playerKey: string; provider: 'naver' | 'kakao' | 'discord' | 'firebase' | 'guest' } | null> {
  const socialSess = getAuthenticatedNaverSession(req);
  if (socialSess) {
    return { playerKey: `${socialSess.provider}:${socialSess.uid}`, provider: socialSess.provider };
  }

  const authHeader = String(req.headers.authorization || '');
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (bearerToken) {
    const fbUser = await verifyFirebaseIdToken(bearerToken);
    if (fbUser) {
      return { playerKey: `fb:${fbUser.sub}`, provider: 'firebase' };
    }
  }

  const headerGuest = String(req.headers['x-guest-friend-key'] || '').trim();
  if (GUEST_KEY_RE.test(headerGuest)) {
    return { playerKey: headerGuest, provider: 'guest' };
  }

  const bodyGuest =
    req.body && typeof req.body === 'object' && typeof (req.body as Record<string, unknown>).guestKey === 'string'
      ? String((req.body as Record<string, unknown>).guestKey).trim()
      : '';
  if (GUEST_KEY_RE.test(bodyGuest)) {
    return { playerKey: bodyGuest, provider: 'guest' };
  }

  return null;
}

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

function ensureProfileExists(
  playerKey: string,
  nicknameFallback = '모험가',
  options?: { friendCodeHint?: string; avatarData?: string | null; initialLastSeenAt?: number },
): ProfileRow {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM player_profiles WHERE player_key = ?')
    .get(playerKey) as ProfileRow | undefined;
  if (existing) return existing;

  const now = Date.now();
  let code =
    options?.friendCodeHint && /^AP-[A-Z0-9]{6}$/.test(options.friendCodeHint)
      ? options.friendCodeHint
      : generateFriendCode(playerKey);
  let suffix = 0;
  while (
    db.prepare('SELECT 1 FROM player_profiles WHERE friend_code = ?').get(code)
  ) {
    suffix++;
    code = generateFriendCode(`${playerKey}:${suffix}`);
  }

  const nick = sanitizeConsentText(nicknameFallback, 20) || '모험가';
  const lastSeen = typeof options?.initialLastSeenAt === 'number' ? options.initialLastSeenAt : now;
  const avatar = sanitizeAvatarData(options?.avatarData);
  db.prepare(
    `INSERT INTO player_profiles (
      player_key, friend_code, nickname, avatar_data,
      current_room_id, current_world_name, current_game_mode,
      is_multiplayer_joinable, last_seen_at, updated_at
    ) VALUES (?, ?, ?, ?, NULL, NULL, NULL, 0, ?, ?)`,
  ).run(playerKey, code, nick, avatar, lastSeen, now);

  return db
    .prepare('SELECT * FROM player_profiles WHERE player_key = ?')
    .get(playerKey) as unknown as ProfileRow;
}

export function migrateGuestFriendsToAccount(
  authPlayerKey: string,
  guestKey: string,
  onFriendshipChanged?: (userA: string, userB: string) => void,
): string[] {
  if (!authPlayerKey || authPlayerKey.startsWith('guest:') || !GUEST_KEY_RE.test(guestKey)) {
    return [];
  }
  const db = getDb();
  const guestProfile = db
    .prepare('SELECT player_key FROM player_profiles WHERE player_key = ?')
    .get(guestKey) as { player_key: string } | undefined;
  if (!guestProfile) return [];

  ensureProfileExists(authPlayerKey, '모험가');
  const migratedPeers: string[] = [];
  const now = Date.now();

  const guestFriendships = db
    .prepare('SELECT user_a, user_b, created_at FROM friendships WHERE user_a = ? OR user_b = ?')
    .all(guestKey, guestKey) as Array<{ user_a: string; user_b: string; created_at: number }>;

  for (const row of guestFriendships) {
    const peer = row.user_a === guestKey ? row.user_b : row.user_a;
    if (!peer || peer === authPlayerKey || peer === guestKey) continue;
    const [ua, ub] = orderedPair(authPlayerKey, peer);
    const exists = db
      .prepare('SELECT 1 FROM friendships WHERE user_a = ? AND user_b = ?')
      .get(ua, ub);
    if (!exists) {
      db.prepare(
        'INSERT OR IGNORE INTO friendships (user_a, user_b, created_at) VALUES (?, ?, ?)',
      ).run(ua, ub, row.created_at || now);
      migratedPeers.push(peer);
    }
    db.prepare('DELETE FROM friendships WHERE user_a = ? AND user_b = ?').run(row.user_a, row.user_b);
  }

  const guestRequests = db
    .prepare('SELECT id, from_key, to_key, created_at FROM friend_requests WHERE from_key = ? OR to_key = ?')
    .all(guestKey, guestKey) as Array<{
    id: string;
    from_key: string;
    to_key: string;
    created_at: number;
  }>;

  for (const reqRow of guestRequests) {
    const nextFrom = reqRow.from_key === guestKey ? authPlayerKey : reqRow.from_key;
    const nextTo = reqRow.to_key === guestKey ? authPlayerKey : reqRow.to_key;
    db.prepare('DELETE FROM friend_requests WHERE id = ?').run(reqRow.id);
    if (!nextFrom || !nextTo || nextFrom === nextTo) continue;

    const [ua, ub] = orderedPair(nextFrom, nextTo);
    const alreadyFriends = db
      .prepare('SELECT 1 FROM friendships WHERE user_a = ? AND user_b = ?')
      .get(ua, ub);
    if (alreadyFriends) continue;

    // Auto-accept if mutual request now exists
    const reverse = db
      .prepare('SELECT id FROM friend_requests WHERE from_key = ? AND to_key = ?')
      .get(nextTo, nextFrom) as { id: string } | undefined;
    if (reverse) {
      db.prepare('DELETE FROM friend_requests WHERE id = ?').run(reverse.id);
      db.prepare(
        'INSERT OR IGNORE INTO friendships (user_a, user_b, created_at) VALUES (?, ?, ?)',
      ).run(ua, ub, now);
      migratedPeers.push(nextFrom === authPlayerKey ? nextTo : nextFrom);
    } else {
      db.prepare(
        'INSERT OR IGNORE INTO friend_requests (id, from_key, to_key, created_at) VALUES (?, ?, ?, ?)',
      ).run(`freq_${crypto.randomUUID().slice(0, 12)}`, nextFrom, nextTo, reqRow.created_at || now);
    }
  }

  for (const peer of migratedPeers) {
    onFriendshipChanged?.(authPlayerKey, peer);
  }
  return migratedPeers;
}

export function migrateGuestKeyFromRequest(
  req: express.Request,
  authPlayerKey: string,
  onFriendshipChanged?: (userA: string, userB: string) => void,
): string[] {
  const headerGuest = String(req.headers['x-guest-friend-key'] || '').trim();
  if (!GUEST_KEY_RE.test(headerGuest)) return [];
  return migrateGuestFriendsToAccount(authPlayerKey, headerGuest, onFriendshipChanged);
}

export interface FriendRouteOptions {
  onFriendshipChanged?: (userA: string, userB: string) => void;
}

export function registerFriendRoutes(
  app: express.Express,
  options?: FriendRouteOptions,
): void {
  initFriendsSchema();
  const db = getDb();

  // Broadcast live presence, nickname & joinable multiplayer room
  app.post('/api/friends/heartbeat', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }

    const caller = await resolveCallerPlayerKey(req);
    if (!caller) {
      res.status(400).json({ success: false, error: '플레이어 식별 정보를 확인할 수 없습니다.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const current = ensureProfileExists(caller.playerKey, '모험가');
    const nickname = sanitizeConsentText(body.nickname, 20) || current.nickname;
    const avatarData = sanitizeAvatarData(body.avatarData) ?? current.avatar_data;
    const rawRoomId = typeof body.currentRoomId === 'string' ? body.currentRoomId.trim() : '';
    const currentRoomId = rawRoomId && ROOM_ID_RE.test(rawRoomId) ? rawRoomId : null;
    const currentWorldName =
      currentRoomId ? sanitizeConsentText(body.currentWorldName, 36) || '멀티플레이 월드' : null;
    const rawMode = typeof body.currentGameMode === 'string' ? body.currentGameMode.trim() : '';
    const currentGameMode =
      currentRoomId && (rawMode === 'survival' || rawMode === 'creative') ? rawMode : null;
    const isJoinable = currentRoomId && body.isMultiplayerJoinable !== false ? 1 : 0;
    const now = Date.now();

    db.prepare(
      `UPDATE player_profiles
       SET nickname = ?, avatar_data = ?, current_room_id = ?, current_world_name = ?,
           current_game_mode = ?, is_multiplayer_joinable = ?, last_seen_at = ?, updated_at = ?
       WHERE player_key = ?`,
    ).run(
      nickname,
      avatarData,
      currentRoomId,
      currentWorldName,
      currentGameMode,
      isJoinable,
      now,
      now,
      caller.playerKey,
    );

    if (caller.provider !== 'guest') {
      migrateGuestKeyFromRequest(req, caller.playerKey, options?.onFriendshipChanged);
    }

    res.json({
      success: true,
      myPlayerKey: caller.playerKey,
      myFriendCode: current.friend_code,
      nickname,
    });
  });

  // Hydrate friendships from durable cloud/account backup (cross-container / restart persistence)
  app.post('/api/friends/sync', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveCallerPlayerKey(req);
    if (!caller || caller.provider === 'guest') {
      res.status(401).json({ success: false, error: '로그인한 계정에서만 친구 동기화를 실행할 수 있습니다.' });
      return;
    }

    ensureProfileExists(caller.playerKey, '모험가');
    migrateGuestKeyFromRequest(req, caller.playerKey, options?.onFriendshipChanged);

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawFriends = Array.isArray(body.friends) ? body.friends.slice(0, 100) : [];
    const syncedPeers: string[] = [];
    const now = Date.now();

    for (const item of rawFriends) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const friendKey = typeof entry.playerKey === 'string' ? entry.playerKey.trim() : '';
      if (!ACCOUNT_KEY_RE.test(friendKey) || friendKey === caller.playerKey) continue;

      const nickname = sanitizeConsentText(entry.nickname, 20) || '모험가';
      const friendCodeHint =
        typeof entry.friendCode === 'string' ? entry.friendCode.trim().toUpperCase() : undefined;
      const avatarData = sanitizeAvatarData(entry.avatarData);

      ensureProfileExists(friendKey, nickname, {
        friendCodeHint,
        avatarData,
        initialLastSeenAt: 0,
      });

      const [ua, ub] = orderedPair(caller.playerKey, friendKey);
      const exists = db
        .prepare('SELECT 1 FROM friendships WHERE user_a = ? AND user_b = ?')
        .get(ua, ub);
      if (!exists) {
        db.prepare(
          'INSERT OR IGNORE INTO friendships (user_a, user_b, created_at) VALUES (?, ?, ?)',
        ).run(ua, ub, now);
        syncedPeers.push(friendKey);
      }
    }

    for (const peer of syncedPeers) {
      options?.onFriendshipChanged?.(caller.playerKey, peer);
    }

    res.json({ success: true, syncedCount: syncedPeers.length });
  });

  // Get friend list, incoming & outgoing requests, same-room peers, and my friend code
  app.get('/api/friends', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const caller = await resolveCallerPlayerKey(req);
    if (!caller) {
      res.status(400).json({ success: false, error: '플레이어 식별 정보가 없습니다.' });
      return;
    }

    const me = ensureProfileExists(caller.playerKey, '모험가');
    if (caller.provider !== 'guest') {
      migrateGuestKeyFromRequest(req, caller.playerKey, options?.onFriendshipChanged);
    }
    const now = Date.now();

    const friendRows = db
      .prepare(
        `SELECT p.*, f.created_at AS friend_since
         FROM friendships f
         JOIN player_profiles p
           ON p.player_key = CASE WHEN f.user_a = ? THEN f.user_b ELSE f.user_a END
         WHERE f.user_a = ? OR f.user_b = ?
         ORDER BY p.is_multiplayer_joinable DESC, p.last_seen_at DESC`,
      )
      .all(caller.playerKey, caller.playerKey, caller.playerKey) as unknown as Array<
      ProfileRow & { friend_since: number }
    >;

    const incomingRows = db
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

    const outgoingRows = db
      .prepare(
        `SELECT r.id AS request_id, r.created_at AS requested_at, p.*
         FROM friend_requests r
         JOIN player_profiles p ON p.player_key = r.to_key
         WHERE r.from_key = ?
         ORDER BY r.created_at DESC`,
      )
      .all(caller.playerKey) as unknown as Array<
      ProfileRow & { request_id: string; requested_at: number }
    >;

    const queryRoomRaw = typeof req.query.roomId === 'string' ? req.query.roomId.trim() : '';
    const activeRoomId =
      queryRoomRaw && ROOM_ID_RE.test(queryRoomRaw)
        ? queryRoomRaw
        : me.current_room_id && now - me.last_seen_at <= ONLINE_THRESHOLD_MS
          ? me.current_room_id
          : null;

    const roomPeerRows =
      activeRoomId && activeRoomId !== 'main'
        ? (db
            .prepare(
              `SELECT * FROM player_profiles
               WHERE current_room_id = ?
                 AND player_key != ?
                 AND last_seen_at >= ?
               ORDER BY (player_key NOT LIKE 'guest:%') DESC, last_seen_at DESC
               LIMIT 24`,
            )
            .all(activeRoomId, caller.playerKey, now - ONLINE_THRESHOLD_MS) as unknown as ProfileRow[])
        : [];

    const mapFriendProfile = (p: ProfileRow) => {
      const isOnline = now - p.last_seen_at <= ONLINE_THRESHOLD_MS;
      return {
        playerKey: p.player_key,
        friendCode: p.friend_code,
        nickname: p.nickname,
        avatarData: p.avatar_data,
        isAccountUser: !p.player_key.startsWith('guest:'),
        isOnline,
        currentRoomId: isOnline && p.is_multiplayer_joinable ? p.current_room_id : null,
        currentWorldName: isOnline && p.is_multiplayer_joinable ? p.current_world_name : null,
        currentGameMode: isOnline && p.is_multiplayer_joinable ? p.current_game_mode : null,
        isMultiplayerJoinable: Boolean(isOnline && p.is_multiplayer_joinable && p.current_room_id),
        lastSeenAt: p.last_seen_at,
      };
    };

    const roomPeers = roomPeerRows.map((p) => {
      const [ua, ub] = orderedPair(caller.playerKey, p.player_key);
      const isFriend = Boolean(
        db.prepare('SELECT 1 FROM friendships WHERE user_a = ? AND user_b = ?').get(ua, ub),
      );
      const hasOutgoing = Boolean(
        db
          .prepare('SELECT 1 FROM friend_requests WHERE from_key = ? AND to_key = ?')
          .get(caller.playerKey, p.player_key),
      );
      const hasIncoming = Boolean(
        db
          .prepare('SELECT 1 FROM friend_requests WHERE from_key = ? AND to_key = ?')
          .get(p.player_key, caller.playerKey),
      );
      return {
        ...mapFriendProfile(p),
        isFriend,
        hasOutgoing,
        hasIncoming,
      };
    });

    res.json({
      success: true,
      myPlayerKey: me.player_key,
      myFriendCode: me.friend_code,
      myNickname: me.nickname,
      isAccountUser: !me.player_key.startsWith('guest:'),
      friends: friendRows.map((r) => ({
        ...mapFriendProfile(r),
        friendSince: r.friend_since,
      })),
      incomingRequests: incomingRows.map((r) => ({
        requestId: r.request_id,
        requestedAt: r.requested_at,
        ...mapFriendProfile(r),
      })),
      outgoingRequests: outgoingRows.map((r) => ({
        requestId: r.request_id,
        requestedAt: r.requested_at,
        ...mapFriendProfile(r),
      })),
      roomPeers,
    });
  });

  // Search players by nickname or exact friend code
  app.get('/api/friends/search', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const caller = await resolveCallerPlayerKey(req);
    if (!caller) {
      res.status(400).json({ success: false, error: '플레이어 식별 정보가 없습니다.' });
      return;
    }

    ensureProfileExists(caller.playerKey, '모험가');
    const qRaw = typeof req.query.q === 'string' ? req.query.q : '';
    const q = sanitizeConsentText(qRaw, 24);
    if (!q || q.length < 1) {
      res.json({ success: true, results: [] });
      return;
    }

    const qUpper = q.toUpperCase();
    const escapedLike = `%${q.replace(/[\\%_]/g, '\\$&')}%`;

    const matches = db
      .prepare(
        `SELECT * FROM player_profiles
         WHERE player_key != ?
           AND (UPPER(friend_code) = ? OR nickname LIKE ? ESCAPE '\\')
         ORDER BY (player_key NOT LIKE 'guest:%') DESC, last_seen_at DESC
         LIMIT 20`,
      )
      .all(caller.playerKey, qUpper, escapedLike) as unknown as ProfileRow[];

    const now = Date.now();
    const results = matches.map((p) => {
      const [ua, ub] = orderedPair(caller.playerKey, p.player_key);
      const isFriend = Boolean(
        db
          .prepare('SELECT 1 FROM friendships WHERE user_a = ? AND user_b = ?')
          .get(ua, ub),
      );
      const hasOutgoing = Boolean(
        db
          .prepare('SELECT 1 FROM friend_requests WHERE from_key = ? AND to_key = ?')
          .get(caller.playerKey, p.player_key),
      );
      const hasIncoming = Boolean(
        db
          .prepare('SELECT 1 FROM friend_requests WHERE from_key = ? AND to_key = ?')
          .get(p.player_key, caller.playerKey),
      );
      const isOnline = now - p.last_seen_at <= ONLINE_THRESHOLD_MS;

      return {
        playerKey: p.player_key,
        friendCode: p.friend_code,
        nickname: p.nickname,
        avatarData: p.avatar_data,
        isAccountUser: !p.player_key.startsWith('guest:'),
        isOnline,
        isMultiplayerJoinable: Boolean(isOnline && p.is_multiplayer_joinable && p.current_room_id),
        currentWorldName: isOnline && p.is_multiplayer_joinable ? p.current_world_name : null,
        isFriend,
        hasOutgoing,
        hasIncoming,
      };
    });

    res.json({ success: true, results });
  });

  // Send friend request (by targetPlayerKey, friend code, or exact nickname)
  app.post('/api/friends/request', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveCallerPlayerKey(req);
    if (!caller) {
      res.status(400).json({ success: false, error: '플레이어 식별 정보가 없습니다.' });
      return;
    }

    ensureProfileExists(caller.playerKey, '모험가');
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const targetKeyRaw = typeof body.targetPlayerKey === 'string' ? body.targetPlayerKey.trim() : '';
    const queryRaw = sanitizeConsentText(body.query, 24) || '';

    let target: ProfileRow | undefined;
    if (targetKeyRaw && targetKeyRaw !== caller.playerKey) {
      target = db
        .prepare('SELECT * FROM player_profiles WHERE player_key = ?')
        .get(targetKeyRaw) as ProfileRow | undefined;
      if (!target && ACCOUNT_KEY_RE.test(targetKeyRaw)) {
        const hintNick = sanitizeConsentText(body.targetNickname, 20) || '모험가';
        const hintCode =
          typeof body.targetFriendCode === 'string' ? body.targetFriendCode.trim().toUpperCase() : undefined;
        target = ensureProfileExists(targetKeyRaw, hintNick, {
          friendCodeHint: hintCode,
          avatarData: sanitizeAvatarData(body.targetAvatarData),
          initialLastSeenAt: 0,
        });
      }
    } else if (queryRaw) {
      target = db
        .prepare(
          `SELECT * FROM player_profiles
           WHERE player_key != ? AND (UPPER(friend_code) = ? OR LOWER(nickname) = LOWER(?))
           ORDER BY (player_key NOT LIKE 'guest:%') DESC, last_seen_at DESC
           LIMIT 1`,
        )
        .get(caller.playerKey, queryRaw.toUpperCase(), queryRaw) as ProfileRow | undefined;
    }

    if (!target) {
      res.status(404).json({
        success: false,
        error: '해당 닉네임 또는 친구 코드의 플레이어를 찾을 수 없습니다.',
      });
      return;
    }

    const [ua, ub] = orderedPair(caller.playerKey, target.player_key);
    const alreadyFriend = db
      .prepare('SELECT 1 FROM friendships WHERE user_a = ? AND user_b = ?')
      .get(ua, ub);
    if (alreadyFriend) {
      res.json({ success: true, status: 'already_friends', targetNickname: target.nickname });
      return;
    }

    // If the target already sent us a request, accept mutually right away
    const incoming = db
      .prepare('SELECT id FROM friend_requests WHERE from_key = ? AND to_key = ?')
      .get(target.player_key, caller.playerKey) as { id: string } | undefined;

    const now = Date.now();
    if (incoming) {
      db.prepare('DELETE FROM friend_requests WHERE id = ?').run(incoming.id);
      db.prepare(
        'INSERT OR IGNORE INTO friendships (user_a, user_b, created_at) VALUES (?, ?, ?)',
      ).run(ua, ub, now);
      options?.onFriendshipChanged?.(caller.playerKey, target.player_key);
      res.json({
        success: true,
        status: 'accepted',
        targetNickname: target.nickname,
      });
      return;
    }

    const reqId = `freq_${crypto.randomUUID().slice(0, 12)}`;
    db.prepare(
      'INSERT OR IGNORE INTO friend_requests (id, from_key, to_key, created_at) VALUES (?, ?, ?, ?)',
    ).run(reqId, caller.playerKey, target.player_key, now);
    options?.onFriendshipChanged?.(caller.playerKey, target.player_key);

    res.json({
      success: true,
      status: 'sent',
      targetNickname: target.nickname,
    });
  });

  // Accept or decline an incoming friend request
  app.post('/api/friends/respond', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveCallerPlayerKey(req);
    if (!caller) {
      res.status(400).json({ success: false, error: '플레이어 식별 정보가 없습니다.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const requestId = typeof body.requestId === 'string' ? body.requestId.trim() : '';
    const action = body.action === 'accept' ? 'accept' : 'decline';

    const row = db
      .prepare('SELECT id, from_key, to_key FROM friend_requests WHERE id = ? AND to_key = ?')
      .get(requestId, caller.playerKey) as
      | { id: string; from_key: string; to_key: string }
      | undefined;

    if (!row) {
      res.status(404).json({ success: false, error: '친구 요청을 찾을 수 없습니다.' });
      return;
    }

    db.prepare('DELETE FROM friend_requests WHERE id = ?').run(row.id);
    if (action === 'accept') {
      const [ua, ub] = orderedPair(row.from_key, row.to_key);
      db.prepare(
        'INSERT OR IGNORE INTO friendships (user_a, user_b, created_at) VALUES (?, ?, ?)',
      ).run(ua, ub, Date.now());
    }
    options?.onFriendshipChanged?.(row.from_key, row.to_key);

    res.json({ success: true, action, peerKey: row.from_key });
  });

  // Remove a friend or cancel an outgoing friend request
  app.delete('/api/friends/:targetKey', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const caller = await resolveCallerPlayerKey(req);
    if (!caller) {
      res.status(400).json({ success: false, error: '플레이어 식별 정보가 없습니다.' });
      return;
    }

    const targetKey = decodeURIComponent(String(req.params.targetKey || '')).trim().slice(0, 80);
    if (!targetKey) {
      res.status(400).json({ success: false });
      return;
    }

    const [ua, ub] = orderedPair(caller.playerKey, targetKey);
    db.prepare('DELETE FROM friendships WHERE user_a = ? AND user_b = ?').run(ua, ub);
    db.prepare(
      'DELETE FROM friend_requests WHERE (from_key = ? AND to_key = ?) OR (from_key = ? AND to_key = ?)',
    ).run(caller.playerKey, targetKey, targetKey, caller.playerKey);
    options?.onFriendshipChanged?.(caller.playerKey, targetKey);

    res.json({ success: true });
  });
}
